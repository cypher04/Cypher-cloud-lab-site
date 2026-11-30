# PR tool added an attribution footer to PR bodies

- **Date:** 2026-11-28
- **Task / PR:** CCL-TASK-21 · PRs #3, #4 and #5 (incident); guard added in this task's PR
- **Tags:** `git`, `ci`

## Problem
PRs #3, #4 and #5 each ended with a `---` rule and a footer line crediting Claude Code, linking to claude.ai. Nobody wrote it: the body passed to the PR tool had no footer. It breaks the repo rule that Sam is the only contributor and no tool attribution appears anywhere.

## Root cause
The PR-creation tool silently appends that footer to every new PR body. Editing a PR body afterwards can re-add it too (seen 30 Nov on PR #8 with `gh api -X PATCH`), so always re-check the stored body after any edit. Nothing in the repo checked PR text, so it went unnoticed until review.

## Fix
Rewrote each PR body without the footer straight after the PR was opened, then checked the stored body with `gh api repos/cypher04/Cypher-cloud-lab-site/pulls/<n> --jq .body`. That became a standing step (Decision log CCL-DEC-21).

## Prevention
- `.github/workflows/no-attribution.yml` runs on every PR open, edit, reopen and push. It strips attribution lines from the body, then the **`no-attribution`** check fails if the title, body or any commit message still has one, or any non-merge commit isn't authored and committed by Sam.
- The patterns live in `scripts/attribution.ts`, with tests in `tests/attribution.test.ts`. Add a new pattern there, with a test, if a new form ever shows up. The word "claude" on its own is deliberately not banned.
- The workflow uses `pull_request_target`, so both the workflow and the rules come from `main` and a PR can't loosen its own check (Copilot finding on PR #6). It never checks out PR code. The one PR that moved the trigger from `pull_request` to `pull_request_target` (PR #7) got no run, because the `pull_request_target` workflow didn't exist on `main` yet. Every later PR gets a run.
- `no-attribution` must be a required status check on `main` (Abiodun sets this in branch protection).
- Keep the manual habit too: `git log --format='%an <%ae> | %cn <%ce>%n%B' origin/main..HEAD` before every push.
