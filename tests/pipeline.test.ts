import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pullPortfolio } from '../src/lib/portfolio/pipeline.ts';
import { fakeSource, repo, schema, SVG, validFile } from './helpers.ts';

const now = new Date('2026-11-28T12:00:00Z');
const json = (v: unknown) => JSON.stringify(v);

test('valid repo becomes a typed project with its diagram', async () => {
  const source = fakeSource([repo('cloud_data_plat')], {
    'cypher04/cloud_data_plat:portfolio.json': json(validFile()),
    'cypher04/cloud_data_plat:docs/architecture.svg': SVG,
  });
  const { data, diagrams } = await pullPortfolio({ owner: 'cypher04', source, schema, now });

  assert.equal(data.generatedAt, '2026-11-28T12:00:00.000Z');
  assert.equal(data.skipped.length, 0);
  assert.equal(data.projects.length, 1);
  const [p] = data.projects;
  assert.equal(p.slug, 'cloud-data-platform');
  assert.equal(p.repo.fullName, 'cypher04/cloud_data_plat');
  assert.equal(p.diagramFile, 'portfolio/cloud-data-platform/architecture.svg');
  assert.deepEqual(diagrams, [{ slug: 'cloud-data-platform', file: p.diagramFile, bytes: SVG }]);
  assert.ok(source.calls.every((c) => c.endsWith('@main')), 'reads from main only');
});

test('ignores repos without the portfolio topic and archived repos', async () => {
  const source = fakeSource(
    [repo('untagged', ['terraform']), repo('old', ['portfolio'], { archived: true })],
    {},
  );
  const { data } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.deepEqual(data, { generatedAt: now.toISOString(), schemaVersion: 2, projects: [], skipped: [] });
  assert.deepEqual(source.calls, []);
});

test('missing portfolio.json skips that project only', async () => {
  const source = fakeSource([repo('a-good'), repo('b-missing')], {
    'cypher04/a-good:portfolio.json': json(validFile()),
    'cypher04/a-good:docs/architecture.svg': SVG,
  });
  const { data } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.equal(data.projects.length, 1);
  assert.deepEqual(data.skipped, [
    { repo: 'cypher04/b-missing', reason: 'missing-portfolio-json', details: ['No portfolio.json on main'] },
  ]);
});

test('malformed JSON is skipped', async () => {
  const source = fakeSource([repo('broken')], { 'cypher04/broken:portfolio.json': '{ "name": ' });
  const { data } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.equal(data.projects.length, 0);
  assert.equal(data.skipped[0].reason, 'invalid-json');
});

test('schema-invalid file is skipped with the validation errors', async () => {
  const bad = { ...validFile(), status: 'Done' };
  const source = fakeSource([repo('bad')], { 'cypher04/bad:portfolio.json': json(bad) });
  const { data } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.equal(data.skipped[0].reason, 'schema-invalid');
  assert.match(data.skipped[0].details.join(), /\/status: must be one of/);
});

test('a diagram path that leaves the repo is rejected', async () => {
  const source = fakeSource([repo('sneaky')], {
    'cypher04/sneaky:portfolio.json': json({ ...validFile(), diagram: '../../etc/x.svg' }),
  });
  const { data } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.equal(data.skipped[0].reason, 'schema-invalid');
  assert.match(data.skipped[0].details.join(), /relative path inside the repo/);
});

test('missing diagram is skipped', async () => {
  const source = fakeSource([repo('nodiagram')], { 'cypher04/nodiagram:portfolio.json': json(validFile()) });
  const { data } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.equal(data.skipped[0].reason, 'missing-diagram');
});

test('duplicate slug keeps the first repo and skips the second', async () => {
  const files = {
    'cypher04/a:portfolio.json': json(validFile()),
    'cypher04/a:docs/architecture.svg': SVG,
    'cypher04/b:portfolio.json': json(validFile()),
    'cypher04/b:docs/architecture.svg': SVG,
  };
  const { data } = await pullPortfolio({ owner: 'cypher04', source: fakeSource([repo('b'), repo('a')], files), schema, now });
  assert.deepEqual(data.projects.map((p) => p.repo.fullName), ['cypher04/a']);
  assert.equal(data.skipped[0].reason, 'duplicate-slug');
});

test('a fetch error on one repo does not stop the others', async () => {
  const source = fakeSource([repo('a-flaky'), repo('b-good')], {
    'cypher04/a-flaky:portfolio.json': new Error('socket hang up'),
    'cypher04/b-good:portfolio.json': json(validFile()),
    'cypher04/b-good:docs/architecture.svg': SVG,
  });
  const { data } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.equal(data.projects.length, 1);
  assert.deepEqual(data.skipped, [{ repo: 'cypher04/a-flaky', reason: 'fetch-failed', details: ['socket hang up'] }]);
});

test('a slug too long for a directory name is skipped, not fatal', async () => {
  const source = fakeSource([repo('long')], {
    'cypher04/long:portfolio.json': json({ ...validFile(), slug: 'a'.repeat(256) }),
  });
  const { data } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.equal(data.skipped[0].reason, 'schema-invalid');
  assert.match(data.skipped[0].details.join(), /\/slug: must be at most 100 characters/);
});

test('valid projects that are not Shipped are skipped quietly', async () => {
  const source = fakeSource([repo('a-building'), repo('b-review'), repo('c-shipped')], {
    'cypher04/a-building:portfolio.json': json({ ...validFile(), slug: 'a', status: 'Building' }),
    'cypher04/b-review:portfolio.json': json({ ...validFile(), slug: 'b', status: 'In review' }),
    'cypher04/c-shipped:portfolio.json': json({ ...validFile(), slug: 'c' }),
    'cypher04/c-shipped:docs/architecture.svg': SVG,
  });
  const { data, diagrams } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.deepEqual(data.projects.map((p) => p.slug), ['c']);
  assert.deepEqual(data.skipped, [], 'not reported or logged to RAID');
  assert.equal(diagrams.length, 1);
  assert.ok(!source.calls.some((c) => c.includes('a-building:docs')), 'no diagram fetch for unshipped work');
});

test('the diagram size is read at pull time so the page can reserve space', async () => {
  const sized = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675"></svg>');
  const source = fakeSource([repo('cloud_data_plat')], {
    'cypher04/cloud_data_plat:portfolio.json': json(validFile()),
    'cypher04/cloud_data_plat:docs/architecture.svg': sized,
  });
  const { data } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.deepEqual(data.projects[0].diagramSize, { width: 1200, height: 675 });

  const unsized = fakeSource([repo('cloud_data_plat')], {
    'cypher04/cloud_data_plat:portfolio.json': json(validFile()),
    'cypher04/cloud_data_plat:docs/architecture.svg': SVG,
  });
  const second = await pullPortfolio({ owner: 'cypher04', source: unsized, schema, now });
  assert.equal('diagramSize' in second.data.projects[0], false);
});

test('a project with no diagram field still goes live, without a diagram', async () => {
  const { diagram: _omit, ...noDiagram } = validFile() as Record<string, unknown>;
  const source = fakeSource([repo('ai_assistant')], {
    'cypher04/ai_assistant:portfolio.json': json(noDiagram),
  });
  const { data, diagrams } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.equal(data.skipped.length, 0);
  assert.equal(data.projects.length, 1);
  assert.equal(data.projects[0].diagramFile, undefined);
  assert.deepEqual(diagrams, []);
});

test('monitoring screenshot is copied in; a missing one drops the tile, not the project', async () => {
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 3, 0x20, 0, 0, 1, 0xc2]);
  const monitoring = { image: 'docs/monitoring.png', alt: 'Requests and failures during a slot swap' };
  const source = fakeSource([repo('a-shot'), repo('b-noshot')], {
    'cypher04/a-shot:portfolio.json': json({ ...validFile(), slug: 'a-shot', monitoring }),
    'cypher04/a-shot:docs/architecture.svg': SVG,
    'cypher04/a-shot:docs/monitoring.png': PNG,
    'cypher04/b-noshot:portfolio.json': json({ ...validFile(), slug: 'b-noshot', monitoring }),
    'cypher04/b-noshot:docs/architecture.svg': SVG,
  });
  const { data, diagrams } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.equal(data.skipped.length, 0);
  const [a, b] = data.projects;
  assert.equal(a.monitoringFile, 'portfolio/a-shot/monitoring.png');
  assert.deepEqual(a.monitoringSize, { width: 800, height: 450 });
  assert.ok(diagrams.some((d) => d.file === a.monitoringFile));
  assert.equal(b.monitoring, undefined);
  assert.equal(b.monitoringFile, undefined);
});

test('a diagram with a repeated component id is dropped, the project stays', async () => {
  const node = (id: string) => ({ id, name: 'Azure App Service', kind: 'app', what: 'Serves the app to users.', why: 'Managed identity, no keys.' });
  const architecture = (ids: string[]) => ({ groups: [{ nodes: ids.map(node) }] });
  const source = fakeSource([repo('a-dup'), repo('b-ok')], {
    'cypher04/a-dup:portfolio.json': json({ ...validFile(), slug: 'a-dup', architecture: { ...architecture(['app']), edge: [{ ...node('app'), kind: 'edge' }] } }),
    'cypher04/a-dup:docs/architecture.svg': SVG,
    'cypher04/b-ok:portfolio.json': json({ ...validFile(), slug: 'b-ok', architecture: architecture(['web', 'db']) }),
    'cypher04/b-ok:docs/architecture.svg': SVG,
  });
  const { data } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  assert.equal(data.skipped.length, 0);
  const [a, b] = data.projects;
  assert.equal(a.architecture, undefined);
  assert.ok(a.diagramFile, 'the static diagram still shows');
  assert.deepEqual(b.architecture?.groups[0].nodes.map((n) => n.id), ['web', 'db']);
});

test('flows that name a missing component are dropped; the diagram stays', async () => {
  const n = (id: string) => ({ id, name: `Node ${id}`, kind: 'app', what: 'Does the thing it does.', why: 'Because it has to be there.' });
  const architecture = { groups: [{ nodes: [n('web'), n('search')] }], flows: [{ from: 'web', to: 'nowhere', text: 'This flow points at nothing.' }] };
  const good = { groups: [{ nodes: [n('web'), n('search')] }], flows: [{ from: 'web', to: 'search', text: 'It searches the index.' }] };
  const source = fakeSource([repo('a-bad'), repo('b-good')], {
    'cypher04/a-bad:portfolio.json': json({ ...validFile(), slug: 'a-bad', architecture }),
    'cypher04/a-bad:docs/architecture.svg': SVG,
    'cypher04/b-good:portfolio.json': json({ ...validFile(), slug: 'b-good', architecture: good }),
    'cypher04/b-good:docs/architecture.svg': SVG,
  });
  const { data } = await pullPortfolio({ owner: 'cypher04', source, schema, now });
  const [a, b] = data.projects;
  assert.ok(a.architecture);
  assert.equal(a.architecture.flows, undefined);
  assert.equal(b.architecture?.flows?.length, 1);
});
