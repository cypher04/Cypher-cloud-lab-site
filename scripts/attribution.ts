// Shared rules for the `no-attribution` check (CCL-TASK-21).
// Used by scripts/no-attribution.ts in CI and covered by tests/attribution.test.ts.
// Sam is the only contributor to this repo: no tool attribution may appear in a
// PR title, PR body or commit message, and every commit is Sam's.

export const SAM_EMAIL = '362148597+sam-cypherlabs@users.noreply.github.com';

export type Rule = { name: string; pattern: RegExp };

// Case-insensitive. Each rule is specific enough that ordinary prose passes:
// the word "claude" on its own is never banned.
export const RULES: readonly Rule[] = [
  { name: 'Generated with/by Claude Code', pattern: /generated\s+(?:with|by)\s+\[?\s*claude\s+code\b/i },
  { name: 'claude.ai/code link', pattern: /claude\.ai\/code/i },
  { name: 'Co-Authored-By: Claude', pattern: /co-authored-by:\s*claude\b/i },
  { name: 'Claude-Session:', pattern: /claude-session:/i },
  { name: 'noreply@anthropic.com', pattern: /noreply@anthropic\.com/i },
  { name: 'Hidden attribution marker', pattern: /claude-projects-attribution/i },
  // "Requested by" only at the start of a line, allowing Markdown/emphasis
  // or quote markers in front (e.g. "_Requested by **X**_", "> Requested by").
  { name: 'Requested by header', pattern: /^[\s>*_#~`-]*requested\s+by\b/i },
];

export type Finding = { line: number; text: string; rule: string };

/** Every line of `text` that matches a rule (1-based line numbers). */
export function findAttribution(text: string | null | undefined): Finding[] {
  if (!text) return [];
  const findings: Finding[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const rule = RULES.find((r) => r.pattern.test(line));
    if (rule) findings.push({ line: i + 1, text: line.trim(), rule: rule.name });
  });
  return findings;
}

const isBlank = (line: string) => line.trim() === '';
const isRule = (line: string) => /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line);

/**
 * Removes attribution lines from a PR body, plus a horizontal rule (`---`) that
 * only served to separate one: a rule whose nearest non-blank neighbour (above or
 * below) is a removed line. A `---` directly under text is a heading underline and
 * is always kept. Returns the body unchanged (same string) when nothing matched.
 */
export function stripAttribution(body: string | null | undefined): string {
  if (!body) return body ?? '';
  const lines = body.split(/\r?\n/);
  const removed = lines.map((line) => RULES.some((r) => r.pattern.test(line)));
  if (!removed.includes(true)) return body;

  const neighbour = (i: number, step: 1 | -1) => {
    for (let j = i + step; j >= 0 && j < lines.length; j += step) {
      if (!isBlank(lines[j])) return j;
    }
    return -1;
  };
  lines.forEach((line, i) => {
    if (removed[i] || !isRule(line)) return;
    if (i > 0 && !isBlank(lines[i - 1])) return; // setext heading underline
    const above = neighbour(i, -1);
    const below = neighbour(i, 1);
    if ((above >= 0 && removed[above]) || (below >= 0 && removed[below])) removed[i] = true;
  });

  const kept = lines.filter((_, i) => !removed[i]);
  let start = 0;
  let end = kept.length;
  while (start < end && isBlank(kept[start])) start++;
  while (end > start && isBlank(kept[end - 1])) end--;
  return start < end ? kept.slice(start, end).join('\n') + '\n' : '';
}

export type Commit = {
  sha: string;
  message: string;
  authorEmail: string | null;
  committerEmail: string | null;
  parents: number;
};

/** Problems with a PR's commits: attribution in any message, or a non-merge commit not by Sam. */
export function checkCommits(commits: Commit[], samEmail = SAM_EMAIL): string[] {
  const problems: string[] = [];
  for (const c of commits) {
    const short = c.sha.slice(0, 7);
    for (const f of findAttribution(c.message)) {
      problems.push(`commit ${short} message line ${f.line}: ${f.rule} ("${f.text}")`);
    }
    if (c.parents > 1) continue; // merge commits (e.g. "Update branch") are made by GitHub
    const want = samEmail.toLowerCase();
    if ((c.authorEmail ?? '').toLowerCase() !== want) {
      problems.push(`commit ${short}: author is ${c.authorEmail ?? 'unknown'}, expected ${samEmail}`);
    }
    if ((c.committerEmail ?? '').toLowerCase() !== want) {
      problems.push(`commit ${short}: committer is ${c.committerEmail ?? 'unknown'}, expected ${samEmail}`);
    }
  }
  return problems;
}
