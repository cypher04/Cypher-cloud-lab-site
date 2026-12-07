// Build-time pull: list the owner's repos tagged `portfolio`, fetch each
// portfolio.json, diagram and monitoring screenshot from main, validate, and return typed data.
// One bad repo is skipped and reported; it never fails the whole build.
// Only finished work goes public: a valid project that isn't Shipped is
// skipped quietly (not reported, not logged to RAID).

import type { PortfolioSource } from './github.ts';
import type { PortfolioData, PortfolioFile, PortfolioProject, SkippedProject } from './types.ts';
import { validate, type Schema } from './validate.ts';
import { imageSize } from './image-size.ts';

export const PORTFOLIO_TOPIC = 'portfolio';
export const SOURCE_REF = 'main';
/** The slug becomes a directory name; keep it well inside filesystem limits. */
export const MAX_SLUG_LENGTH = 100;

export interface Diagram {
  slug: string;
  /** Site-relative output path, e.g. portfolio/<slug>/architecture.svg */
  file: string;
  bytes: Uint8Array;
}

export interface PullResult {
  data: PortfolioData;
  diagrams: Diagram[];
}

interface PullOptions {
  owner: string;
  source: PortfolioSource;
  schema: Schema;
  now?: Date;
}

function safeRepoPath(p: string): boolean {
  return !p.startsWith('/') && !p.includes('\\') && p.split('/').every((s) => s !== '' && s !== '.' && s !== '..');
}

export async function pullPortfolio({ owner, source, schema, now = new Date() }: PullOptions): Promise<PullResult> {
  const repos = (await source.listRepos(owner))
    .filter((r) => r.topics.includes(PORTFOLIO_TOPIC) && !r.archived)
    .sort((a, b) => a.fullName.localeCompare(b.fullName));

  const projects: PortfolioProject[] = [];
  const skipped: SkippedProject[] = [];
  const diagrams: Diagram[] = [];
  const slugs = new Set<string>();

  for (const repo of repos) {
    const skip = (reason: SkippedProject['reason'], details: string[]) =>
      skipped.push({ repo: repo.fullName, reason, details });

    let raw: Uint8Array | null;
    try {
      raw = await source.getFile(repo.fullName, 'portfolio.json', SOURCE_REF);
    } catch (err) {
      skip('fetch-failed', [String((err as Error).message ?? err)]);
      continue;
    }
    if (!raw) {
      skip('missing-portfolio-json', [`No portfolio.json on ${SOURCE_REF}`]);
      continue;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder().decode(raw));
    } catch (err) {
      skip('invalid-json', [(err as Error).message]);
      continue;
    }

    const errors = validate(schema, parsed);
    const file = parsed as PortfolioFile;
    if (errors.length === 0 && file.diagram !== undefined && !safeRepoPath(file.diagram)) {
      errors.push(`/diagram: must be a relative path inside the repo`);
    }
    if (errors.length === 0 && file.slug.length > MAX_SLUG_LENGTH) {
      errors.push(`/slug: must be at most ${MAX_SLUG_LENGTH} characters`);
    }
    if (errors.length > 0) {
      skip('schema-invalid', errors);
      continue;
    }

    if (file.status !== 'Shipped') continue;

    if (slugs.has(file.slug)) {
      skip('duplicate-slug', [`Slug "${file.slug}" is already used by another repo`]);
      continue;
    }

    const files: Diagram[] = [];
    const project: PortfolioProject = { ...file, repo: { fullName: repo.fullName, url: repo.url, pushedAt: repo.pushedAt } };

    // Optional clickable diagram. Component ids become element ids on the
    // page, so a repeated id would select two components at once. Like the
    // monitoring tile, a bad diagram is dropped (the static image or text
    // shows instead); the project still goes live.
    if (file.architecture) {
      const ids = [...(file.architecture.edge ?? []), ...file.architecture.groups.flatMap((g) => g.nodes)].map((n) => n.id);
      if (new Set(ids).size !== ids.length) delete project.architecture;
      // A flow that names a component that isn't there can't be drawn: drop
      // the flows (the diagram falls back to the plain clickable layout).
      else if (file.architecture.flows) {
        const known = new Set(ids);
        const ok = file.architecture.flows.every((f) => known.has(f.from) && known.has(f.to) && (f.via === undefined || known.has(f.via)));
        if (!ok) project.architecture = { ...file.architecture, flows: undefined };
      }
    }

    // Optional monitoring screenshot. Unlike the diagram, a bad or missing
    // path only drops the proof tile; the project still goes live.
    if (file.monitoring) {
      const { image } = file.monitoring;
      let shot: Uint8Array | null = null;
      if (safeRepoPath(image)) {
        try {
          shot = await source.getFile(repo.fullName, image, SOURCE_REF);
        } catch {
          shot = null;
        }
      }
      if (shot) {
        const ext = image.slice(image.lastIndexOf('.') + 1).toLowerCase();
        const monitoringFile = `portfolio/${file.slug}/monitoring.${ext}`;
        files.push({ slug: file.slug, file: monitoringFile, bytes: shot });
        project.monitoringFile = monitoringFile;
        const size = imageSize(shot, ext);
        if (size) project.monitoringSize = size;
      } else {
        delete project.monitoring;
      }
    }

    // No diagram yet: the project still gets its case study, without the image.
    if (file.diagram === undefined) {
      slugs.add(file.slug);
      diagrams.push(...files);
      projects.push(project);
      continue;
    }

    let diagram: Uint8Array | null;
    try {
      diagram = await source.getFile(repo.fullName, file.diagram, SOURCE_REF);
    } catch (err) {
      skip('fetch-failed', [String((err as Error).message ?? err)]);
      continue;
    }
    if (!diagram) {
      skip('missing-diagram', [`Diagram "${file.diagram}" not found on ${SOURCE_REF}`]);
      continue;
    }

    const ext = file.diagram.slice(file.diagram.lastIndexOf('.') + 1).toLowerCase();
    const diagramFile = `portfolio/${file.slug}/architecture.${ext}`;
    slugs.add(file.slug);
    diagrams.push(...files, { slug: file.slug, file: diagramFile, bytes: diagram });
    const size = imageSize(diagram, ext);
    projects.push({ ...project, diagramFile, ...(size ? { diagramSize: size } : {}) });
  }

  return {
    data: { generatedAt: now.toISOString(), schemaVersion: 2, projects, skipped },
    diagrams,
  };
}
