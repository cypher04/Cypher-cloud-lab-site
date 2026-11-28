// Typed portfolio data for pages. Generated at build time by
// scripts/pull-portfolio.ts; empty if the pull hasn't run (e.g. a fresh clone).

import type { PortfolioData, PortfolioProject } from '../lib/portfolio/types.ts';

const generated = import.meta.glob<PortfolioData>('./portfolio.generated.json', { eager: true, import: 'default' });
const data: PortfolioData | undefined = generated['./portfolio.generated.json'];

/** Shipped first, then newest push first. */
export const projects: readonly PortfolioProject[] = [...(data?.projects ?? [])].sort((a, b) => {
  const shipped = Number(b.status === 'Shipped') - Number(a.status === 'Shipped');
  return shipped || b.repo.pushedAt.localeCompare(a.repo.pushedAt);
});

export function getProject(slug: string): PortfolioProject | undefined {
  return projects.find((p) => p.slug === slug);
}

export type { PortfolioProject } from '../lib/portfolio/types.ts';
