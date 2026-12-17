// Pure helpers for the case study page (CCL-TASK-33, mockup v5). Kept free of
// Astro so they're unit-tested.

import type { ArchNode, Architecture, CodeLink, PortfolioProject } from '../portfolio/types.ts';

export interface Section {
  id: string;
  title: string;
  /** Two-digit number shown before the heading, e.g. "01". */
  num: string;
}

/**
 * Sections in mockup order. A section only appears when its data exists, so
 * the page never shows a placeholder ("no pending states", CCL-DEC-43).
 */
export function caseStudySections(project: Pick<PortfolioProject, 'cost_monthly_gbp'> & Partial<Pick<PortfolioProject, 'checks'>>): Section[] {
  const all: { id: string; title: string; show: boolean }[] = [
    { id: 'problem', title: 'The problem', show: true },
    { id: 'architecture', title: 'Architecture', show: true },
    { id: 'decisions', title: 'Key decisions', show: true },
    { id: 'scale', title: 'Scalability', show: true },
    { id: 'review', title: 'Review results', show: Boolean(project.checks?.length) },
    { id: 'cost', title: 'Cost', show: typeof project.cost_monthly_gbp === 'number' && project.cost_monthly_gbp > 0 },
  ];
  return all.filter((s) => s.show).map((s, i) => ({ id: s.id, title: s.title, num: String(i + 1).padStart(2, '0') }));
}

/** The code button: portfolio.json `code`, else the GitHub repo. null hides it. */
export function codeLink(project: Pick<PortfolioProject, 'code' | 'repo'>): CodeLink | null {
  if (project.code) return project.code.public ? project.code : null;
  return { host: 'github', url: project.repo.url, public: true };
}

/** The project after this one, wrapping round; none when there's only one. */
export function nextProject<T>(projects: readonly T[], index: number): T | undefined {
  if (projects.length < 2) return undefined;
  return projects[(index + 1) % projects.length];
}

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });

export function formatGbp(amount: number): string {
  return gbp.format(amount);
}

/**
 * Text alternative for the architecture diagram: the project's own
 * `diagram_alt` when given, otherwise the request path (`flow`) and services.
 * Shown as the figure caption, so everyone gets it, not only screen readers.
 */
export function diagramDescription(
  project: Pick<PortfolioProject, 'diagram_alt' | 'flow' | 'services'>,
): string {
  if (project.diagram_alt) return project.diagram_alt;
  const services = `Services: ${project.services.join(', ')}.`;
  return project.flow && project.flow.length > 1 ? `Request path: ${project.flow.join(' → ')}. ${services}` : services;
}

const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });
// en-CA formats as YYYY-MM-DD, so <time datetime> shows the same London day as the text.
const isoDay = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/London' });

/** "4 December 2026" from an ISO date-time (the repo's last push). null if unreadable. */
export function formatUpdated(iso: string): { text: string; datetime: string } | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return { text: longDate.format(d), datetime: isoDay.format(d) };
}

/**
 * Share of the monthly budget the Infracost estimate uses, as a whole percent
 * (0-100, capped). null when either number is missing, so no bar is drawn.
 */
/** Cost as a whole percent of the budget, uncapped (for the label); null without both. */
export function budgetPercent(
  project: Pick<PortfolioProject, 'cost_monthly_gbp' | 'budget_monthly_gbp'>,
): number | null {
  const { cost_monthly_gbp: cost, budget_monthly_gbp: budget } = project;
  if (typeof cost !== 'number' || typeof budget !== 'number' || budget <= 0) return null;
  return Math.max(0, Math.round((cost / budget) * 100));
}

/** The same percent capped at 100, for the bar's width. */
export function budgetShare(
  project: Pick<PortfolioProject, 'cost_monthly_gbp' | 'budget_monthly_gbp'>,
): number | null {
  const percent = budgetPercent(project);
  return percent === null ? null : Math.min(100, percent);
}

/** Every component in the diagram, top to bottom, left to right. */
export function archNodes(arch: Architecture): ArchNode[] {
  return [...(arch.edge ?? []), ...arch.groups.flatMap((g) => g.nodes)];
}

/** Id of the component shown first: `selected` when it exists, else the first one. */
export function archSelected(arch: Architecture): string | undefined {
  const nodes = archNodes(arch);
  return nodes.find((n) => n.id === arch.selected)?.id ?? nodes[0]?.id;
}

/** One numbered flow step as the component pop-up shows it (CCL-TASK-63). */
export interface NodeStep {
  /** Step number, 1-based, matching the numbered list and the marker. */
  n: number;
  /** "From", "To" or "Through". */
  dir: 'From' | 'To' | 'Through';
  /** Name of the component at the other end ("A to B" when passing through). */
  other: string;
}

/** The numbered flows a component takes part in, from its point of view. */
export function nodeSteps(arch: Architecture, id: string): NodeStep[] {
  const name = new Map(archNodes(arch).map((n) => [n.id, n.name]));
  const label = (x: string) => name.get(x) ?? x;
  const out: NodeStep[] = [];
  (arch.flows ?? []).forEach((f, i) => {
    if (f.from === id) out.push({ n: i + 1, dir: 'To', other: label(f.to) });
    else if (f.to === id) out.push({ n: i + 1, dir: 'From', other: label(f.from) });
    else if (f.via === id) out.push({ n: i + 1, dir: 'Through', other: `${label(f.from)} to ${label(f.to)}` });
  });
  return out;
}

/** Where a component sits on the diagram: its subnet, the services box, or nothing for edge components. */
export function nodeZone(arch: Architecture, id: string): string | undefined {
  const group = arch.groups.find((g) => g.nodes.some((n) => n.id === id));
  if (!group) return undefined;
  if (group.outside_vnet) return arch.services;
  const vnet = arch.zone ?? 'VNet';
  return group.label ? `${vnet} · ${group.label}` : vnet;
}

/** Budget left over a month, in pounds; null without both numbers or when over budget. */
export function budgetHeadroom(
  project: Pick<PortfolioProject, 'cost_monthly_gbp' | 'budget_monthly_gbp'>,
): number | null {
  const { cost_monthly_gbp: cost, budget_monthly_gbp: budget } = project;
  if (typeof cost !== 'number' || typeof budget !== 'number' || cost <= 0 || cost > budget) return null;
  return budget - cost;
}
