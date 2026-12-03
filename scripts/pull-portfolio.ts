// `npm run portfolio:pull` (runs before every build).
// Writes src/data/portfolio.generated.json and public/portfolio/<slug>/*.
// Exit code is always 0: a broken project is skipped, not fatal.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { GitHubSource } from '../src/lib/portfolio/github.ts';
import { pullPortfolio } from '../src/lib/portfolio/pipeline.ts';
import { logSkippedToRaid } from '../src/lib/portfolio/raid.ts';
import type { PortfolioData } from '../src/lib/portfolio/types.ts';

const OWNER = process.env.PORTFOLIO_OWNER ?? 'cypher04';
const DATA_FILE = 'src/data/portfolio.generated.json';
const PUBLIC_DIR = 'public';
const inActions = process.env.GITHUB_ACTIONS === 'true';

const warn = (msg: string) => console.warn(inActions ? `::warning title=portfolio::${msg}` : `warning: ${msg}`);

async function main(): Promise<void> {
  const schema = JSON.parse(await readFile('schema/portfolio.schema.json', 'utf8'));
  const source = new GitHubSource({ token: process.env.PORTFOLIO_GITHUB_TOKEN || process.env.GITHUB_TOKEN || undefined });

  let result;
  try {
    result = await pullPortfolio({ owner: OWNER, source, schema });
  } catch (err) {
    // GitHub unreachable or rate limited with no cache: keep the last good data.
    warn(`Could not list repos (${(err as Error).message}); keeping the previous portfolio data.`);
    const previous = await readFile(DATA_FILE, 'utf8').catch(() => null);
    let usable = false;
    try {
      usable = previous !== null && JSON.parse(previous).schemaVersion === 2;
    } catch {
      usable = false;
    }
    if (!usable) {
      if (previous) warn('Previous portfolio data is not schema v2; publishing an empty portfolio instead.');
      await rm(join(PUBLIC_DIR, 'portfolio'), { recursive: true, force: true });
      const empty: PortfolioData = { generatedAt: new Date().toISOString(), schemaVersion: 2, projects: [], skipped: [] };
      await mkdir(dirname(DATA_FILE), { recursive: true });
      await writeFile(DATA_FILE, `${JSON.stringify(empty, null, 2)}\n`);
    }
    return;
  }

  await rm(join(PUBLIC_DIR, 'portfolio'), { recursive: true, force: true });
  for (const d of result.diagrams) {
    const out = join(PUBLIC_DIR, d.file);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, d.bytes);
  }
  await mkdir(dirname(DATA_FILE), { recursive: true });
  await writeFile(DATA_FILE, `${JSON.stringify(result.data, null, 2)}\n`);

  console.log(`portfolio: ${result.data.projects.length} project(s), ${result.data.skipped.length} skipped`);
  for (const s of result.data.skipped) warn(`Skipped ${s.repo}: ${s.reason}. ${s.details.join('; ')}`);

  const token = process.env.NOTION_TOKEN;
  const dataSourceId = process.env.NOTION_RAID_DATA_SOURCE_ID;
  if (token && dataSourceId && result.data.skipped.length > 0) {
    try {
      const created = await logSkippedToRaid(result.data.skipped, {
        token, dataSourceId, today: new Date().toISOString().slice(0, 10),
      });
      console.log(`portfolio: logged ${created} new RAID issue(s)`);
    } catch (err) {
      warn(`RAID logging failed: ${(err as Error).message}`);
    }
  }
}

await main();
