import { readFileSync } from 'node:fs';
import type { PortfolioSource, RepoInfo } from '../src/lib/portfolio/github.ts';

export const schema = JSON.parse(readFileSync('schema/portfolio.schema.json', 'utf8'));
export const validFile = (): Record<string, unknown> =>
  JSON.parse(readFileSync('tests/fixtures/valid-portfolio.json', 'utf8'));

export const SVG = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>');

export function repo(name: string, topics = ['portfolio'], extra: Partial<RepoInfo> = {}): RepoInfo {
  return {
    fullName: `cypher04/${name}`,
    url: `https://github.com/cypher04/${name}`,
    pushedAt: '2026-11-20T10:00:00Z',
    topics,
    archived: false,
    ...extra,
  };
}

/** In-memory GitHub: files keyed "owner/repo:path". */
export function fakeSource(repos: RepoInfo[], files: Record<string, string | Uint8Array | Error>): PortfolioSource & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    async listRepos() {
      return repos;
    },
    async getFile(fullName, path, ref) {
      calls.push(`${fullName}:${path}@${ref}`);
      const f = files[`${fullName}:${path}`];
      if (f instanceof Error) throw f;
      if (f === undefined) return null;
      return typeof f === 'string' ? new TextEncoder().encode(f) : f;
    },
  };
}
