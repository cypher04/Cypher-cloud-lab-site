# Testing the portfolio pull from an agent sandbox

- **Area:** Pipeline, CI
- **Tags:** `pipeline`, `ci`
- **Last checked:** 2026-11-28

## The gotcha
In an agent sandbox, `npm run portfolio:pull` can't reach the GitHub API properly. The sandbox's own `GITHUB_TOKEN` is rejected (401), and without a token the shared IP is already rate limited (403). The script then warns and keeps the previous data, so the build still passes but nothing was actually pulled.

## Do this
- Rely on the unit tests (`npm test`) for pipeline logic. They use a fake GitHub source and cover every skip case and the HTTP cache and rate-limit fallbacks. They don't cover the script's keep-previous-data path during an outage, or the deploy cache restore.
- Treat the PR's CI run as the live check: look for the `portfolio: N project(s), M skipped` line in the build log.
- Don't commit or publish data generated in the sandbox.

## Why
CI uses the workflow token (or `PORTFOLIO_GITHUB_TOKEN` once Abiodun adds it), which works. First seen on PR #3 (CCL-TASK-18).
