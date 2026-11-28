# Generated file nearly committed on another branch

- **Date:** 2026-11-28
- **Task / PR:** CCL-TASK-15 · https://github.com/cypher04/Cypher-cloud-lab-site/pull/4
- **Tags:** `git`

## Problem
The first push of the Lighthouse CI branch included `src/data/portfolio.generated.json`, a build output.

## Root cause
The file was created by a build on the CCL-TASK-18 branch, which is also where it's gitignored. Switching to a new branch from `main` (which doesn't ignore it yet) left it untracked, and `git add -A` picked it up.

## Fix
Removed it from the commit and force-pushed the feature branch before review. PR #4 only has its own three files.

## Prevention
- Run `git status --short` and read it before `git add -A`, especially after switching branches.
- Clean build outputs when switching branches: `rm -rf src/data/portfolio.generated.json public/portfolio dist`.
- Once PR #3 merges, `main` ignores these paths and the trap goes away.
