// Types for portfolio.json v2. Keep in step with schema/portfolio.schema.json:
// the schema is the contract, these types are how the site reads it.

export type ProjectStatus = 'Building' | 'In review' | 'Shipped';

export interface Decision {
  title: string;
  why: string;
  /** Optional: the option not taken and why (case study "Instead of"). */
  instead?: string;
  /** Optional one-line reason, shown as "Why:". */
  reason?: string;
  /** Optional lesson, shown in a "What I'd do differently" disclosure. */
  next_time?: string;
}

/** One component in the clickable architecture diagram. */
export interface ArchNode {
  id: string;
  name: string;
  /** Short line under the name. */
  detail?: string;
  /** Legend colour: edge (violet), app (blue), data and ops (teal). */
  kind: 'edge' | 'app' | 'data';
  icon?: ArchIcon;
  /** Optional Terraform resource type, shown when selected. */
  resource?: string;
  /** What it does. */
  what: string;
  /** Why it's here. */
  why: string;
  /** Inspector rows (reference layout): SKU or tier, network path, identity, monthly cost. */
  sku?: string;
  network?: string;
  identity?: string;
  cost?: string;
}

export type ArchIcon =
  | 'shield' | 'app' | 'app-idle' | 'database' | 'key' | 'pulse' | 'search'
  | 'ai' | 'storage' | 'network' | 'identity' | 'user' | 'pipeline' | 'function'
  | 'private-endpoint' | 'firewall' | 'gateway' | 'monitor' | 'vnet';

/** One numbered flow in the reference layout. */
export interface ArchFlow {
  from: string;
  /** Optional component the line passes through, e.g. a private endpoint. */
  via?: string;
  to: string;
  label?: string;
  text: string;
}

export interface ArchGroup {
  /** Draws the group as its own dashed box with this label. */
  label?: string;
  /** Line under the group, e.g. "swap after /health passes". */
  note?: string;
  /** Reference layout: draw this group in the services box beside the VNet. */
  outside_vnet?: boolean;
  nodes: ArchNode[];
}

/** Optional clickable architecture diagram (replaces the static image). */
export interface Architecture {
  entry?: string;
  edge?: ArchNode[];
  zone?: string;
  groups: ArchGroup[];
  /** Reference layout: resource group label. */
  resource_group?: string;
  /** Reference layout: label of the services box (groups with outside_vnet). */
  services?: string;
  /** Numbered flows; when present the page draws the reference layout. */
  flows?: ArchFlow[];
  /** Id of the component shown first; default the first one. */
  selected?: string;
}

/** Optional monitoring screenshot for the proof strip. */
export interface Monitoring {
  image: string;
  alt: string;
  caption?: string;
}

/** One row of Review results. */
export interface ReviewResult {
  check: string;
  result: string;
  pass?: boolean;
}

/** Optional CI/CD pipeline shown in the case study proof strip. */
export interface Pipeline {
  host: 'gitlab' | 'github';
  url: string;
  stages: string[];
}

/** A short label/value pair beside the Projects list card. */
export interface Fact {
  label: string;
  value: string;
  /** Optional sub-line under the figure on the case study. */
  note?: string;
}

export interface CodeLink {
  host: 'github' | 'gitlab';
  url: string;
  /** false: the site shows no code button. */
  public: boolean;
}

/** Exactly what a project repo's portfolio.json contains. */
export interface PortfolioFile {
  name: string;
  slug: string;
  summary: string;
  /** Optional short label over the card, e.g. "Release engineering". */
  category?: string;
  /** The problem it solves. No client or company name. */
  problem: string;
  stack: string[];
  services: string[];
  /** Optional request or data path for the Home card's flow strip (2-4 steps). */
  flow?: string[];
  /** Optional repo-relative path to the architecture diagram; leave out if there is none yet. */
  diagram?: string;
  /** Optional text description of the diagram: what connects to what, and the request or data path. */
  diagram_alt?: string;
  /** Optional clickable architecture diagram. */
  architecture?: Architecture;
  highlights: string[];
  decisions: Decision[];
  scalability: string;
  cost_monthly_gbp: number;
  /** Optional facts: case study headline figures (max 4); the Projects list card shows the first 3. */
  facts?: Fact[];
  /** Optional design budget a month; with cost_monthly_gbp it draws the budget bar. */
  budget_monthly_gbp?: number;
  /** Optional CI/CD pipeline for the proof strip. */
  pipeline?: Pipeline;
  /** Optional monitoring screenshot for the proof strip. */
  monitoring?: Monitoring;
  /** Optional Review results. */
  checks?: ReviewResult[];
  /** Optional biggest line in the Infracost breakdown. */
  cost_biggest_line?: string;
  /** Where the code lives; absent means this GitHub repo. */
  code?: CodeLink;
  status: ProjectStatus;
}

/** A validated project, plus where it came from, ready for the pages. */
export interface PortfolioProject extends PortfolioFile {
  repo: {
    fullName: string;
    url: string;
    /** Last push to the repo, ISO date-time. */
    pushedAt: string;
  };
  /** Site-relative path of the diagram copied in at build time; absent when the project has none. */
  diagramFile?: string;
  /** Intrinsic size read from the diagram at build time; absent if unreadable. */
  diagramSize?: { width: number; height: number };
  /** Site-relative path of the monitoring screenshot copied in at build time. */
  monitoringFile?: string;
  /** Intrinsic size of the monitoring screenshot, when readable. */
  monitoringSize?: { width: number; height: number };
}

export type SkipReason =
  | 'missing-portfolio-json'
  | 'invalid-json'
  | 'schema-invalid'
  | 'missing-diagram'
  | 'duplicate-slug'
  | 'fetch-failed';

export interface SkippedProject {
  repo: string;
  reason: SkipReason;
  details: string[];
}

export interface PortfolioData {
  /** ISO date-time the pipeline ran. */
  generatedAt: string;
  schemaVersion: 2;
  projects: PortfolioProject[];
  skipped: SkippedProject[];
}
