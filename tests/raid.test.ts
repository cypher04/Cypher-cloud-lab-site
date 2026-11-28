import { test } from 'node:test';
import assert from 'node:assert/strict';
import { logSkippedToRaid, raidTitle } from '../src/lib/portfolio/raid.ts';
import type { SkippedProject } from '../src/lib/portfolio/types.ts';

const skipped: SkippedProject[] = [
  { repo: 'cypher04/a', reason: 'schema-invalid', details: ['/status: must be one of'] },
  { repo: 'cypher04/b', reason: 'missing-diagram', details: ['Diagram not found'] },
];

test('creates an Issue only when no open one exists for that repo and reason', async () => {
  const posts: Array<{ url: string; body: any }> = [];
  const impl = (async (url: string, init: { body: string }) => {
    const body = JSON.parse(init.body);
    posts.push({ url, body });
    if (url.endsWith('/query')) {
      const title = body.filter.and[0].title.equals;
      return Response.json({ results: title === raidTitle(skipped[0]) ? [{ id: 'existing' }] : [] });
    }
    return Response.json({ id: 'new' });
  }) as unknown as typeof fetch;

  const created = await logSkippedToRaid(skipped, { token: 'x', dataSourceId: 'ds', today: '2026-11-28', fetchImpl: impl });

  assert.equal(created, 1);
  const create = posts.find((p) => p.url.endsWith('/pages'))!;
  assert.equal(create.body.parent.data_source_id, 'ds');
  assert.equal(create.body.properties.Item.title[0].text.content, 'Portfolio skipped: cypher04/b (missing-diagram)');
  assert.equal(create.body.properties.Kind.select.name, 'Issue');
  assert.equal(create.body.properties.Raised.date.start, '2026-11-28');
});
