# Running TypeScript tests with Node 22

- **Area:** CI, Pipeline
- **Tags:** `ci`, `pipeline`
- **Last checked:** 2026-11-28

## The gotcha
Tests and build scripts are plain `.ts` files run directly by Node 22, with no build step and no test framework. Node only strips types, so some TypeScript doesn't work there, and nothing in the repo type-checks those files yet.

## Do this
- Run `npm test`, which runs `node --test "tests/**/*.test.ts"`. Scripts run as `node scripts/<name>.ts`.
- Import local files with their **`.ts` extension**: `import { validate } from '../src/lib/portfolio/validate.ts'`.
- Avoid syntax that needs compiling: no `enum`, `namespace` or constructor parameter properties. Use `import type` for type-only imports.
- Until a `typecheck` script exists (it needs a `typescript` dev dependency and a Decision log entry), type-check with a throwaway install outside the repo before opening a PR.

## Why
Native type stripping is unflagged from Node 22.18 (`.nvmrc` pins 22). It keeps the repo dependency-free for tests. Introduced in PR #3 (CCL-TASK-18).
