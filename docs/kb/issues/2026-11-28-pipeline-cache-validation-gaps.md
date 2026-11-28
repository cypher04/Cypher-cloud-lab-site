# Portfolio pipeline cache and validation gaps

- **Date:** 2026-11-28
- **Task / PR:** CCL-TASK-18 · https://github.com/cypher04/Cypher-cloud-lab-site/pull/3
- **Tags:** `pipeline`, `ci`

## Problem
The automated review on PR #3 found six real gaps, all fixed before merge:

1. A GitHub outage during deploy would publish an **empty portfolio**: the deploy cache held only HTTP responses, not the last generated data and diagrams.
2. A file deleted from a project repo (404) stayed in the HTTP cache, so a later rate-limit fallback could bring it back.
3. Rate limits were only detected on `403` with `x-ratelimit-remaining: 0`, missing `429` and secondary limits (`403` with `Retry-After`).
4. A very long slug passed the schema but would crash `mkdir` with `ENAMETOOLONG`, failing the build instead of skipping the project.
5. String lengths were counted in UTF-16 units; JSON Schema counts code points.
6. `additionalProperties: false` could be bypassed by keys like `toString` or `constructor`, because the lookup matched inherited properties.

## Root cause
The fallback paths weren't tested end to end, and the in-repo validator copied JavaScript defaults (`.length`, `in`, plain property lookup) that don't match JSON Schema semantics.

## Fix
One commit on PR #3: persisted `src/data/portfolio.generated.json` and `public/portfolio` in the deploy cache; evicted the cache entry on 404; treated 429 and 403 with `Retry-After` as rate limits; capped slugs at 100 characters in the pipeline; counted code points; used `Object.hasOwn`. Fixes 2 to 6 have unit tests (27 tests in total). Fix 1 (keeping the previous data during an outage) is not tested: neither the script's keep-previous-data branch nor the deploy cache restore is exercised by `npm test`, and it will only be proven by a real deploy.

## Prevention
- Every fallback path ("if GitHub is down…", "if rate limited…") needs a test that runs it. Still open: a test for the outage path in `scripts/pull-portfolio.ts`.
- The validator throws on schema keywords it doesn't support, so a schema change forces a validator change and tests in the same PR.
- When writing a validator for a spec, check the spec's definition (code points, own properties) rather than relying on JavaScript defaults.
