// CI entry point for the `no-attribution` check (CCL-TASK-21).
//   node scripts/no-attribution.ts strip   remove attribution lines from the PR body
//   node scripts/no-attribution.ts check   fail if title, body or commits break the rules
// Needs GITHUB_TOKEN, GITHUB_REPOSITORY and PR_NUMBER. The PR text is read from the
// API, never passed through the shell.

import { checkCommits, findAttribution, stripAttribution, type Commit } from './attribution.ts';

const API = process.env.GITHUB_API_URL ?? 'https://api.github.com';
const token = process.env.GITHUB_TOKEN;
const repo = process.env.GITHUB_REPOSITORY;
const pr = process.env.PR_NUMBER;

async function gh(path: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(`${API}/repos/${repo}${path}`, {
    ...init,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${token}`,
      'x-github-api-version': '2022-11-28',
      ...(init.body ? { 'content-type': 'application/json' } : {}),
    },
  });
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path}: HTTP ${res.status} ${await res.text()}`);
  return res.json();
}

async function strip(): Promise<void> {
  const { body } = await gh(`/pulls/${pr}`);
  const clean = stripAttribution(body);
  if (clean === (body ?? '')) {
    console.log('PR body has no attribution lines; nothing to strip.');
    return;
  }
  const removed = findAttribution(body).map((f) => `  - ${f.text}`).join('\n');
  try {
    await gh(`/pulls/${pr}`, { method: 'PATCH', body: JSON.stringify({ body: clean }) });
    console.log(`Removed attribution lines from the PR body:\n${removed}`);
  } catch (err) {
    // e.g. a read-only token on a fork PR: leave it to the check to fail.
    console.log(`::warning title=no-attribution::Could not update the PR body (${(err as Error).message})`);
  }
}

async function listCommits(): Promise<Commit[]> {
  const commits: Commit[] = [];
  for (let page = 1; page <= 3; page++) { // the API returns at most 250 commits
    const batch: any[] = await gh(`/pulls/${pr}/commits?per_page=100&page=${page}`);
    for (const c of batch) {
      commits.push({
        sha: c.sha,
        message: c.commit.message,
        authorEmail: c.commit.author?.email ?? null,
        committerEmail: c.commit.committer?.email ?? null,
        parents: c.parents.length,
      });
    }
    if (batch.length < 100) break;
  }
  return commits;
}

async function check(): Promise<void> {
  const { title, body, commits: total } = await gh(`/pulls/${pr}`); // re-fetched after strip
  const commits = await listCommits();
  const problems = [
    ...findAttribution(title).map((f) => `PR title: ${f.rule} ("${f.text}")`),
    ...findAttribution(body).map((f) => `PR body line ${f.line}: ${f.rule} ("${f.text}")`),
    ...checkCommits(commits),
  ];
  // The API lists at most 250 commits; never pass a PR whose commits weren't all checked.
  if (commits.length < total) {
    problems.push(`only ${commits.length} of ${total} commits could be checked; split the PR`);
  }
  if (problems.length === 0) {
    console.log('No attribution found; every commit is by Sam.');
    return;
  }
  for (const p of problems) console.log(`::error title=no-attribution::${p}`);
  console.log(`\n${problems.length} problem(s). See docs/kb/issues/2026-11-28-pr-tool-attribution-footer.md.`);
  process.exitCode = 1;
}

const mode = process.argv[2];
if (!token || !repo || !pr) {
  console.error('GITHUB_TOKEN, GITHUB_REPOSITORY and PR_NUMBER must be set.');
  process.exit(2);
}
if (mode === 'strip') await strip();
else if (mode === 'check') await check();
else {
  console.error('usage: node scripts/no-attribution.ts strip|check');
  process.exit(2);
}
