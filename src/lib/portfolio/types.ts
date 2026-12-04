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
  /** Optional: what he'd do differently next time, behind a disclosure. */
  next_time?: string;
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
  /** Repo-relative path to the architecture diagram. */
  diagram: string;
  /** Optional text description of the diagram: what connects to what, and the request or data path. */
  diagram_alt?: string;
  highlights: string[];
  decisions: Decision[];
  scalability: string;
  cost_monthly_gbp: number;
  /** Optional facts beside the Projects list card (max 3). */
  facts?: Fact[];
  /** Optional design budget a month; with cost_monthly_gbp it draws the budget bar. */
  budget_monthly_gbp?: number;
  /** Optional CI/CD pipeline for the proof strip. */
  pipeline?: Pipeline;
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
  /** Site-relative path of the diagram copied in at build time. */
  diagramFile: string;
  /** Intrinsic size read from the diagram at build time; absent if unreadable. */
  diagramSize?: { width: number; height: number };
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
