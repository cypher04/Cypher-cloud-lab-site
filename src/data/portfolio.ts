// Typed portfolio data for pages. Generated at build time by
// scripts/pull-portfolio.ts; empty if the pull hasn't run (e.g. a fresh clone).

import type { PortfolioData, PortfolioProject } from '../lib/portfolio/types.ts';

const generated = import.meta.glob<PortfolioData>('./portfolio.generated.json', { eager: true, import: 'default' });
const raw: PortfolioData | undefined = generated['./portfolio.generated.json'];
// Only trust data written by the v2 pipeline. A cached v1 snapshot (restored
// when GitHub is unreachable) could hold unfinished projects or v1 fields.
const data = raw?.schemaVersion === 2 ? raw : undefined;

/** Only Shipped projects reach here (the pull skips the rest); newest push first. */
export const projects: readonly PortfolioProject[] = [...(data?.projects ?? [])].sort((a, b) =>
  b.repo.pushedAt.localeCompare(a.repo.pushedAt),
);

export function getProject(slug: string): PortfolioProject | undefined {
  return projects.find((p) => p.slug === slug);
}

export type { PortfolioProject } from '../lib/portfolio/types.ts';
