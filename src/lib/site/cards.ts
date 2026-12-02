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

/**
 * Short names for card chips and filter chips (mockup v5 shows "WAF v2", not
 * "Application Gateway WAF v2"). Keys are lower case. Anything not listed is
 * shown as written in portfolio.json.
 */
export const SHORT_LABELS: Readonly<Record<string, string>> = {
  'azure app service': 'App Service',
  'application gateway waf v2': 'WAF v2',
  'azure sql database': 'Azure SQL',
  'azure event hubs': 'Event Hubs',
  'azure data lake storage gen2': 'ADLS Gen2',
  'azure synapse analytics': 'Synapse',
  'azure ai search': 'AI Search',
  'azure key vault': 'Key Vault',
  'azure blob storage': 'Blob Storage',
  'azure kubernetes service': 'AKS',
  'azure container registry': 'ACR',
  'application gateway for containers': 'App Gateway for Containers',
  'postgresql flexible server': 'PostgreSQL',
  'azure traffic manager': 'Traffic Manager',
  'azure firewall': 'Azure Firewall',
};

export function shortLabel(name: string): string {
  return SHORT_LABELS[name.trim().toLowerCase()] ?? name;
}

/**
 * Card chips (mockup v5): the IaC tool, then the key Azure services, at most
 * four in all (Ada's rule in v4). "Azure" and the deploy tool are left out:
 * every project is on Azure, and GitLab CI/CD gets its own line.
 */
export function cardTags(project: Pick<PortfolioProject, 'stack' | 'services'>, max = 4): string[] {
  const skip = new Set(['azure', GITLAB.toLowerCase()]);
  const lead = project.stack.find((s) => !skip.has(s.toLowerCase()));
  const tags: string[] = [];
  for (const t of [lead, ...project.services.map(shortLabel)]) {
    if (t && !tags.some((x) => x.toLowerCase() === t.toLowerCase())) tags.push(t);
  }
  return tags.slice(0, max);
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
 * Filter groups (mockup v5): a few short labels a hiring manager scans, not
 * one chip per service. A project joins a group when it uses any listed
 * service (lower case). Services outside every group get no chip; add a group
 * here when a new kind of project ships.
 */
export const FILTER_GROUPS: readonly { key: string; label: string; services: readonly string[] }[] = [
  { key: 'app', label: 'App Service', services: ['azure app service', 'app service', 'deployment slots'] },
  {
    key: 'data',
    label: 'Data & analytics',
    services: ['azure event hubs', 'azure data lake storage gen2', 'azure synapse analytics', 'event hubs', 'synapse'],
  },
  { key: 'pe', label: 'Private Endpoints', services: ['private endpoints'] },
  { key: 'waf', label: 'Application Gateway WAF', services: ['application gateway waf v2', 'application gateway waf'] },
  { key: 'ai', label: 'Azure OpenAI', services: ['azure openai', 'azure ai search'] },
  { key: 'aks', label: 'AKS', services: ['azure kubernetes service', 'aks', 'application gateway for containers'] },
];

/** Filter group keys a project belongs to, in FILTER_GROUPS order. */
export function projectGroups(project: Pick<PortfolioProject, 'services'>): string[] {
  const used = new Set(project.services.map((s) => s.trim().toLowerCase()));
  return FILTER_GROUPS.filter((g) => g.services.some((s) => used.has(s))).map((g) => g.key);
}

/**
 * Filter chips for the Projects page, in FILTER_GROUPS order. A group that
 * matches no project, or every project, is left out: it filters nothing.
 */
export function serviceFilters(projects: readonly Pick<PortfolioProject, 'services'>[]): ServiceFilter[] {
  const counts = new Map<string, number>();
  for (const p of projects) for (const key of projectGroups(p)) counts.set(key, (counts.get(key) ?? 0) + 1);
  return FILTER_GROUPS.map((g) => ({ key: g.key, label: g.label, count: counts.get(g.key) ?? 0 })).filter(
    (f) => f.count > 0 && f.count < projects.length,
  );
}

/** Space-separated filter keys for a project card's data-services attribute. */
export function projectServiceKeys(project: Pick<PortfolioProject, 'services'>): string {
  return projectGroups(project).join(' ');
}
