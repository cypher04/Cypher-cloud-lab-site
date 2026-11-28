# Lighthouse CI with the GitHub Pages base path

- **Area:** Lighthouse, GitHub Pages
- **Tags:** `lighthouse`, `github-pages`, `ci`
- **Last checked:** 2026-11-28

## The gotcha
The site is built with `base: '/Cypher-cloud-lab-site'` (see `astro.config.mjs`), so every asset URL starts with that path. Lighthouse CI's `staticDistDir` serves `dist/` from `/`, so those URLs would 404 and the scores would be meaningless.

## Do this
Serve the build with `astro preview` (which honours `base`), and list full URLs including the base path, as `lighthouserc.json` does:

```json
"startServerCommand": "npx astro preview --port 4321",
"startServerReadyPattern": "localhost:4321",
"url": ["http://localhost:4321/Cypher-cloud-lab-site/"]
```

Run it locally against the sandbox Chromium:

```bash
npm run build
CHROME_PATH=/opt/pw-browsers/chromium npx --yes @lhci/cli@0.15.1 autorun
```

Add each new page template to `url` when it's built. When the custom domain replaces `base`, drop the prefix from the URLs.

## Why
Budgets are asserted on the median of 3 mobile runs. Reports land in `.lighthouseci/` (gitignored) and are uploaded as the `lighthouse-reports` workflow artifact. Set up in PR #4 (CCL-TASK-15).
