# portfolio.json v2: only Shipped projects go public

- **Area:** Pipeline
- **Tags:** `schema`, `portfolio`
- **Last checked:** 2026-12-04

## The gotcha
A project with a valid `portfolio.json` can still be missing from the site. Since v2 the pull keeps only `"status": "Shipped"`. A `Building` or `In review` project is skipped quietly: it isn't in `skipped` and isn't logged to RAID, because it isn't an error.

## Do this
- Use `problem` (2-3 sentences, no client or company name). `scenario` and `review` from v1 are now rejected as unknown properties.
- Set `"status": "Shipped"` only when the project is finished, then the next build picks it up.
- Optional `code`: `{ "host": "github" | "gitlab", "url": "https://...", "public": true }` says where the code lives for the case study's code button. Leave it out to use the GitHub repo the file came from; `"public": false` hides the button.
- Optional `decisions[].instead` (10-400 characters): the option not taken and why. With it, the case study shows the decision as "Chose" (`why`) and "Instead of" (`instead`), as in mockup v5; without it, just `why`. Added 2 Dec (CCL-TASK-33); the schema stays v2.
- Optional `diagram_alt` (40-600 characters): a text description of the diagram, what connects to what and the request or data path. It is shown as the diagram's caption on the case study. Without it, the caption is built from `flow` and `services`. The pipeline also reads the diagram's width and height (SVG width/height or viewBox, PNG, WebP) into `diagramSize`, so the page reserves space and doesn't shift; an SVG with neither gets a 16:9 box. Added 2 Dec after Copilot review of PR #13.
- Optional `decisions[].reason` (10-200 characters): one line shown as "Why:" under Chose / Instead of. Added 4 Dec (CCL-TASK-42).
- Optional `budget_monthly_gbp` (1 or more): with `cost_monthly_gbp` it draws the cost-against-budget bar in the case study proof strip. Optional `pipeline`: `{ "host": "gitlab" | "github", "url": "https://gitlab.com/...", "stages": ["validate", "plan", ...] }` (2-8 stages, in order) for the pipeline tile. A proof tile with no data isn't drawn, and the cost tile needs `cost_monthly_gbp` above 0 (0 is treated as no estimate yet). Added 4 Dec (CCL-TASK-42/43).
- The case study's "Updated" date is the repo's last push (`repo.pushedAt`); there's nothing to set.
- `diagram` is optional (4 Dec, CCL-TASK-49). Leave the field out if the project has no diagram yet: the case study still goes live and Architecture shows the text description (`diagram_alt`, or `flow` and `services`). If `diagram` is set but the file isn't on `main`, the project is still skipped (`missing-diagram`), so a typo doesn't silently drop the image.
- A copyable template lives in the project files under `site-portfolio/`.

## Why
Rule 8 (Decision log, 30 Nov): no fictional clients on the site, and only finished work is public. The schema is the contract (`schema/portfolio.schema.json`); the types in `src/lib/portfolio/types.ts` follow it.
