# Card chips and filters drifted from the approved mockup

- **Date:** 2026-12-02
- **Task / PR:** CCL-TASK-13 · https://github.com/cypher04/Cypher-cloud-lab-site/pull/12
- **Tags:** `a11y`, `pipeline`

## Problem
Nia's review of PR #12 against mockup v5 found the cards showed `stack` (Terraform, Azure, Node.js) where v5 shows key services, and the Projects filter had one chip per full service name (8 chips for 3 projects, scrolling sideways on phones) where v5 has a few short groups. axe also flagged the hero CI panel: an `<aside>` inside a `<section>` (landmark-complementary-is-top-level), and the GitHub link in the hero meta row was 23 px tall.

## Root cause
The card helpers were written from the data shape, not from the mockup's content. The mockup's labels (WAF v2, Data & analytics) aren't in portfolio.json, so they need a mapping in code.

## Fix
`src/lib/site/cards.ts`: `SHORT_LABELS` for chip names, `FILTER_GROUPS` for the filter, `cardTags` now takes the IaC tool plus the first services. The panel is a `div role="group"`; `.meta-row a` has `min-height: 24px`.

## Prevention
Before opening a build PR, compare the built page with the mockup's text, not only its layout. When a new kind of project ships (say AKS or Cosmos DB), add its short label and filter group in `cards.ts`; services outside every group get no filter chip by design.
