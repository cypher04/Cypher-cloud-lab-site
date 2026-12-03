// Types for portfolio.json v2. Keep in step with schema/portfolio.schema.json:
// the schema is the contract, these types are how the site reads it.

export type ProjectStatus = 'Building' | 'In review' | 'Shipped';

export interface Decision {
  title: string;
  why: string;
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
  /** The problem it solves. No client or company name. */
  problem: string;
  stack: string[];
  services: string[];
  /** Repo-relative path to the architecture diagram. */
  diagram: string;
  highlights: string[];
  decisions: Decision[];
  scalability: string;
  cost_monthly_gbp: number;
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
