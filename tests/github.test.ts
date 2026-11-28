import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GitHubSource, RateLimitError } from '../src/lib/portfolio/github.ts';

type Reply = { status: number; body?: string; headers?: Record<string, string> };

function fakeFetch(replies: Reply[]) {
  const seen: Array<{ url: string; headers: Record<string, string> }> = [];
  const impl = (async (url: string, init: { headers: Record<string, string> }) => {
    seen.push({ url, headers: init.headers });
    const r = replies.shift();
    if (!r) throw new Error('unexpected request');
    return new Response(r.status === 304 ? null : (r.body ?? ''), { status: r.status, headers: r.headers });
  }) as unknown as typeof fetch;
  return { impl, seen };
}

async function withCache(fn: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'portfolio-cache-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const repoJson = JSON.stringify([
  { full_name: 'cypher04/x', html_url: 'https://github.com/cypher04/x', pushed_at: '2026-11-01T00:00:00Z', topics: ['portfolio'], archived: false },
]);

test('lists repos with topics and sends the token', () =>
  withCache(async (cacheDir) => {
    const { impl, seen } = fakeFetch([{ status: 200, body: repoJson, headers: { etag: '"a"' } }]);
    const gh = new GitHubSource({ token: 't0k', cacheDir, fetchImpl: impl });
    const repos = await gh.listRepos('cypher04');
    assert.deepEqual(repos, [
      { fullName: 'cypher04/x', url: 'https://github.com/cypher04/x', pushedAt: '2026-11-01T00:00:00Z', topics: ['portfolio'], archived: false },
    ]);
    assert.equal(seen[0].headers.Authorization, 'Bearer t0k');
    assert.match(seen[0].url, /\/users\/cypher04\/repos\?type=owner&per_page=100&page=1$/);
  }));

test('uses the ETag cache: a 304 returns the cached body', () =>
  withCache(async (cacheDir) => {
    const { impl, seen } = fakeFetch([
      { status: 200, body: '{"a":1}', headers: { etag: '"v1"' } },
      { status: 304 },
    ]);
    const gh = new GitHubSource({ cacheDir, fetchImpl: impl });
    await gh.getFile('cypher04/x', 'portfolio.json', 'main');
    const second = await gh.getFile('cypher04/x', 'portfolio.json', 'main');
    assert.equal(new TextDecoder().decode(second!), '{"a":1}');
    assert.equal(seen[1].headers['If-None-Match'], '"v1"');
    assert.match(seen[0].url, /\/repos\/cypher04\/x\/contents\/portfolio\.json\?ref=main$/);
  }));

test('a 404 means the file is missing', () =>
  withCache(async (cacheDir) => {
    const { impl } = fakeFetch([{ status: 404, body: '{}' }]);
    const gh = new GitHubSource({ cacheDir, fetchImpl: impl });
    assert.equal(await gh.getFile('cypher04/x', 'portfolio.json', 'main'), null);
  }));

test('rate limited: serves cache if present, otherwise throws RateLimitError', () =>
  withCache(async (cacheDir) => {
    const limited = { status: 403, body: '{}', headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1' } };
    const { impl } = fakeFetch([{ status: 200, body: 'cached', headers: { etag: '"e"' } }, limited, limited]);
    const gh = new GitHubSource({ cacheDir, fetchImpl: impl });
    await gh.getFile('cypher04/x', 'a.svg', 'main');
    assert.equal(new TextDecoder().decode((await gh.getFile('cypher04/x', 'a.svg', 'main'))!), 'cached');
    await assert.rejects(gh.getFile('cypher04/x', 'b.svg', 'main'), RateLimitError);
  }));

test('a 404 evicts the cached copy so a later rate limit cannot resurrect it', () =>
  withCache(async (cacheDir) => {
    const limited = { status: 403, body: '{}', headers: { 'x-ratelimit-remaining': '0' } };
    const { impl } = fakeFetch([{ status: 200, body: 'old', headers: { etag: '"e"' } }, { status: 404, body: '{}' }, limited]);
    const gh = new GitHubSource({ cacheDir, fetchImpl: impl });
    await gh.getFile('cypher04/x', 'portfolio.json', 'main');
    assert.equal(await gh.getFile('cypher04/x', 'portfolio.json', 'main'), null);
    await assert.rejects(gh.getFile('cypher04/x', 'portfolio.json', 'main'), RateLimitError);
  }));

test('429 and secondary limits (403 + Retry-After) fall back to the cache', () =>
  withCache(async (cacheDir) => {
    const { impl } = fakeFetch([
      { status: 200, body: 'cached', headers: { etag: '"e"' } },
      { status: 429, body: '{}' },
      { status: 403, body: '{}', headers: { 'retry-after': '60', 'x-ratelimit-remaining': '4000' } },
    ]);
    const gh = new GitHubSource({ cacheDir, fetchImpl: impl });
    await gh.getFile('cypher04/x', 'a.svg', 'main');
    for (let i = 0; i < 2; i++) {
      assert.equal(new TextDecoder().decode((await gh.getFile('cypher04/x', 'a.svg', 'main'))!), 'cached');
    }
  }));
