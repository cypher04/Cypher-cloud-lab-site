// Logs skipped projects as Issues in the Notion RAID log. Optional: runs only
// when NOTION_TOKEN and NOTION_RAID_DATA_SOURCE_ID are set (deploy workflow).
// It never creates a second open Issue for the same repo and reason, so the
// nightly rebuild doesn't spam the log.

import type { SkippedProject } from './types.ts';

const NOTION_API = 'https://api.notion.com/v1';
const NOTION_VERSION = '2025-09-03';

export function raidTitle(s: SkippedProject): string {
  return `Portfolio skipped: ${s.repo} (${s.reason})`;
}

interface Options {
  token: string;
  dataSourceId: string;
  today: string;
  fetchImpl?: typeof fetch;
}

export async function logSkippedToRaid(skipped: SkippedProject[], opts: Options): Promise<number> {
  const f = opts.fetchImpl ?? fetch;
  const headers = {
    Authorization: `Bearer ${opts.token}`,
    'Notion-Version': NOTION_VERSION,
    'Content-Type': 'application/json',
  };
  let created = 0;

  for (const s of skipped) {
    const title = raidTitle(s);
    const q = await f(`${NOTION_API}/data_sources/${opts.dataSourceId}/query`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        page_size: 1,
        filter: {
          and: [
            { property: 'Item', title: { equals: title } },
            { property: 'Status', select: { does_not_equal: 'Closed' } },
          ],
        },
      }),
    });
    if (!q.ok) throw new Error(`Notion query failed: ${q.status}`);
    const { results } = (await q.json()) as { results: unknown[] };
    if (results.length > 0) continue;

    const next = `${s.details.slice(0, 5).join('; ')}. Fix portfolio.json on main in ${s.repo}; the next build picks it up.`;
    const res = await f(`${NOTION_API}/pages`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        parent: { type: 'data_source_id', data_source_id: opts.dataSourceId },
        properties: {
          Item: { title: [{ text: { content: title } }] },
          Kind: { select: { name: 'Issue' } },
          Status: { select: { name: 'Open' } },
          Impact: { select: { name: 'Medium' } },
          Owner: { select: { name: 'Sam' } },
          Raised: { date: { start: opts.today } },
          'Mitigation / next step': { rich_text: [{ text: { content: next.slice(0, 2000) } }] },
        },
      }),
    });
    if (!res.ok) throw new Error(`Notion create failed: ${res.status}`);
    created++;
  }
  return created;
}
