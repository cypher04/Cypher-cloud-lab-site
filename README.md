# Abiodun Seyi — portfolio site

Source for my portfolio: Azure cloud infrastructure projects built with Terraform.

- **Stack:** Astro + TypeScript, static output on GitHub Pages
- **Live:** https://cypher04.github.io/Cypher-cloud-lab-site/ (custom domain coming)

## How projects get here

Each project repo tagged `portfolio` includes a `portfolio.json` (see [`schema/portfolio.schema.json`](schema/portfolio.schema.json)). At build time the site reads those files from GitHub and generates a project card and a case study for each one. A merge in a project repo triggers a rebuild; there is also a nightly rebuild.

The pull runs before every build (`npm run portfolio:pull`). A repo with a missing or invalid `portfolio.json`, or a missing diagram, is skipped with a build warning and never breaks the site. Pages read the result from `src/data/portfolio.ts`.

## Develop

```bash
npm ci
npm run dev      # http://localhost:4321
npm run build    # outputs to dist/
npm test         # unit tests (node:test)
```

## Standards

- Performance and accessibility budgets are enforced in CI (Lighthouse, axe-core): target WCAG 2.2 AA.
- Design tokens live in `src/styles/tokens.css`. Use them; don't hardcode colours or spacing.
- Every change goes through a pull request.
