# Website knowledge base

Where Sam and Nia record what they learn building this site, so the same problem never costs time twice. It covers **this website repo only**: the site, its data pipeline, build, CI and deploy. Project repos are out of scope.

## The rule

- **Read before you start.** Before picking up a task, skim the titles in [`issues/`](issues/) and [`notes/`](notes/) and search for the area you're touching (`grep -ril lighthouse docs/kb`).
- **Write the same day you fix.** If something cost you time, write it up in the PR that fixes it, or a follow-up PR the same day. Memory fades fast.

## Two kinds of entry

| Folder | Use it for | Template |
|---|---|---|
| [`issues/`](issues/) | Something broke or nearly shipped broken: a bug, a failed check, a review finding | [`issues/_TEMPLATE.md`](issues/_TEMPLATE.md) |
| [`notes/`](notes/) | How-tos and gotchas worth knowing before you hit them (Astro, GitHub Pages, Lighthouse, accessibility, CI) | [`notes/_TEMPLATE.md`](notes/_TEMPLATE.md) |

## How to write an entry

1. Copy the template. Name the file `YYYY-MM-DD-short-slug.md` in `issues/`, or `short-slug.md` in `notes/`.
2. Keep it short: a reader should get the point in under a minute.
3. Be concrete: name the file, command, error message and the PR.
4. Real events only. Never write up something that didn't happen.
5. **Prevention** is the part that matters. If the fix can become a check (a test, a lint rule, a CI step), say so and open a task for it.
6. Tag it so it's searchable: `astro`, `github-pages`, `lighthouse`, `a11y`, `ci`, `pipeline`, `git`, `performance`.
7. If an entry changes how we work, also propose the change to [`docs/DEV_GUIDE.md`](../DEV_GUIDE.md).

## Index

### Issues
- [2026-11-28 Generated file nearly committed on another branch](issues/2026-11-28-generated-file-committed.md) · `git`
- [2026-12-07 Architecture diagram lines and labels ran through component names](issues/2026-12-07-diagram-labels-collide.md) · `a11y`
- [2026-11-28 Portfolio pipeline cache and validation gaps](issues/2026-11-28-pipeline-cache-validation-gaps.md) · `pipeline`, `ci`
- [2026-11-28 PR tool added an attribution footer to PR bodies](issues/2026-11-28-pr-tool-attribution-footer.md) · `git`, `ci`
- [2026-12-02 Card chips and filters drifted from the approved mockup](issues/2026-12-02-cards-drifted-from-mockup.md) · `a11y`, `pipeline`

### Notes
- [Lighthouse CI with the GitHub Pages base path](notes/lighthouse-ci-base-path.md) · `lighthouse`, `github-pages`, `ci`
- [Running TypeScript tests with Node 22](notes/node-typescript-tests.md) · `ci`, `pipeline`
- [Astro inlines small scripts, which the CSP blocks](notes/astro-scripts-and-csp.md) · `astro`, `csp`, `fonts`
- [Testing the portfolio pull from an agent sandbox](notes/sandbox-github-api.md) · `pipeline`, `ci`
- [GoatCounter analytics and the CSP](notes/goatcounter-analytics.md) · `analytics`, `csp`, `ci`
