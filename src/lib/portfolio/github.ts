// Read-only GitHub client for the build. Every GET is cached on disk with its
// ETag; a 304 reply doesn't count against the rate limit, so nightly rebuilds
// cost almost nothing. When the limit is hit we serve the cached copy.

import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface RepoInfo {
  fullName: string;
  url: string;
  pushedAt: string;
  topics: string[];
  archived: boolean;
}

/** What the pipeline needs from GitHub. Tests pass a fake. */
export interface PortfolioSource {
  listRepos(owner: string): Promise<RepoInfo[]>;
  /** File bytes at `ref`, or null if the file doesn't exist. */
  getFile(fullName: string, path: string, ref: string): Promise<Uint8Array | null>;
}

export class RateLimitError extends Error {}

interface CacheEntry {
  etag: string;
  body: string; // base64
}

interface Options {
  token?: string;
  cacheDir?: string;
  apiBase?: string;
  fetchImpl?: typeof fetch;
}

export class GitHubSource implements PortfolioSource {
  readonly #token?: string;
  readonly #cacheDir: string;
  readonly #api: string;
  readonly #fetch: typeof fetch;

  constructor(opts: Options = {}) {
    this.#token = opts.token;
    this.#cacheDir = opts.cacheDir ?? '.cache/portfolio';
    this.#api = opts.apiBase ?? 'https://api.github.com';
    this.#fetch = opts.fetchImpl ?? fetch;
  }

  async listRepos(owner: string): Promise<RepoInfo[]> {
    const repos: RepoInfo[] = [];
    for (let page = 1; page <= 10; page++) {
      const url = `${this.#api}/users/${encodeURIComponent(owner)}/repos?type=owner&per_page=100&page=${page}`;
      const body = await this.#get(url, 'application/vnd.github+json');
      const batch = JSON.parse(new TextDecoder().decode(body ?? new Uint8Array())) as Array<{
        full_name: string; html_url: string; pushed_at: string; topics?: string[]; archived: boolean;
      }>;
      for (const r of batch) {
        repos.push({ fullName: r.full_name, url: r.html_url, pushedAt: r.pushed_at, topics: r.topics ?? [], archived: r.archived });
      }
      if (batch.length < 100) break;
    }
    return repos;
  }

  async getFile(fullName: string, path: string, ref: string): Promise<Uint8Array | null> {
    const encoded = path.split('/').map(encodeURIComponent).join('/');
    const url = `${this.#api}/repos/${fullName}/contents/${encoded}?ref=${encodeURIComponent(ref)}`;
    return this.#get(url, 'application/vnd.github.raw+json');
  }

  async #get(url: string, accept: string): Promise<Uint8Array | null> {
    const file = join(this.#cacheDir, `${createHash('sha256').update(`${accept} ${url}`).digest('hex')}.json`);
    const cached = await readFile(file, 'utf8').then((t) => JSON.parse(t) as CacheEntry).catch(() => null);

    const headers: Record<string, string> = {
      Accept: accept,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'portfolio-site-build',
    };
    if (this.#token) headers.Authorization = `Bearer ${this.#token}`;
    if (cached) headers['If-None-Match'] = cached.etag;

    const res = await this.#fetch(url, { headers });

    if (res.status === 304 && cached) return Buffer.from(cached.body, 'base64');
    if (res.status === 404) {
      // Gone for real: drop the cached copy so a later rate-limit fallback can't resurrect it.
      await rm(file, { force: true });
      return null;
    }
    const rateLimited =
      res.status === 429 ||
      (res.status === 403 && (res.headers.get('x-ratelimit-remaining') === '0' || res.headers.has('retry-after')));
    if (rateLimited) {
      if (cached) return Buffer.from(cached.body, 'base64');
      throw new RateLimitError(`GitHub rate limit reached (resets ${res.headers.get('x-ratelimit-reset') ?? 'unknown'})`);
    }
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${url}`);

    const bytes = new Uint8Array(await res.arrayBuffer());
    const etag = res.headers.get('etag');
    if (etag) {
      await mkdir(this.#cacheDir, { recursive: true });
      await writeFile(file, JSON.stringify({ etag, body: Buffer.from(bytes).toString('base64') } satisfies CacheEntry));
    }
    return bytes;
  }
}
