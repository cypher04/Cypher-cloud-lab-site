// Pure helpers that turn a portfolio project into what the Home and Projects
// cards show (CCL-TASK-13, mockup v5). Kept free of Astro so they're unit-tested.

import type { PortfolioProject } from '../portfolio/types.ts';

/** Card accent hues from the v5 tokens, in the mockup's order. */
export const HUES = ['teal', 'violet', 'blue'] as const;
export type Hue = (typeof HUES)[number];

/** Cards cycle teal, violet, blue so neighbours never share a colour. */
export function hueFor(index: number): Hue {
  return HUES[((index % HUES.length) + HUES.length) % HUES.length];
}

/** The deploy tool gets its own line on the card instead of a chip. */
export const GITLAB = 'GitLab CI/CD';

export function deploysWithGitLab(project: Pick<PortfolioProject, 'stack'>): boolean {
  return project.stack.some((s) => s.toLowerCase() === GITLAB.toLowerCase());
}

/** At most four tech chips per card (Ada's rule in v4), without the deploy tool. */
export function cardTags(project: Pick<PortfolioProject, 'stack'>, max = 4): string[] {
  return project.stack.filter((s) => s.toLowerCase() !== GITLAB.toLowerCase()).slice(0, max);
}

export interface ServiceFilter {
  /** Stable key used in data attributes. */
  key: string;
  label: string;
  count: number;
}

export function serviceKey(service: string): string {
  return service
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Filter chips for the Projects page: Azure services used by some but not all
 * projects (a chip that matches everything filters nothing), most used first,
 * then A to Z. Capped so the row stays short; it scrolls sideways on phones.
 */
export function serviceFilters(projects: readonly Pick<PortfolioProject, 'services'>[], max = 8): ServiceFilter[] {
  const byKey = new Map<string, ServiceFilter>();
  for (const p of projects) {
    const seen = new Set<string>();
    for (const service of p.services) {
      const key = serviceKey(service);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const existing = byKey.get(key);
      if (existing) existing.count += 1;
      else byKey.set(key, { key, label: service, count: 1 });
    }
  }
  return [...byKey.values()]
    .filter((f) => f.count < projects.length)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'en-GB'))
    .slice(0, max);
}

/** Space-separated filter keys for a project card's data-services attribute. */
export function projectServiceKeys(project: Pick<PortfolioProject, 'services'>): string {
  return [...new Set(project.services.map(serviceKey).filter(Boolean))].join(' ');
}
