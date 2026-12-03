import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caseStudySections, codeLink, diagramDescription, formatGbp, nextProject } from '../src/lib/site/case-study.ts';
import { validate } from '../src/lib/portfolio/validate.ts';
import { schema, validFile } from './helpers.ts';

test('sections follow the mockup order and number themselves', () => {
  assert.deepEqual(
    caseStudySections({ cost_monthly_gbp: 412 }).map((s) => `${s.num} ${s.id}`),
    ['01 problem', '02 architecture', '03 decisions', '04 scale', '05 cost'],
  );
});

test('a section with no data is left out, not shown as pending', () => {
  const ids = caseStudySections({ cost_monthly_gbp: null as unknown as number }).map((s) => s.id);
  assert.equal(ids.includes('cost'), false);
  assert.equal(ids.length, 4);
});

test('code button: portfolio.json code wins, private code hides it, else the repo', () => {
  const repo = { fullName: 'cypher04/x', url: 'https://github.com/cypher04/x', pushedAt: '2026-12-01T00:00:00Z' };
  assert.equal(codeLink({ repo })?.url, 'https://github.com/cypher04/x');
  const gitlab = { host: 'gitlab' as const, url: 'https://gitlab.com/cypher04/x', public: true };
  assert.deepEqual(codeLink({ repo, code: gitlab }), gitlab);
  assert.equal(codeLink({ repo, code: { ...gitlab, public: false } }), null);
});

test('next project wraps round; none with a single project', () => {
  assert.equal(nextProject(['a', 'b', 'c'], 2), 'a');
  assert.equal(nextProject(['a', 'b'], 0), 'b');
  assert.equal(nextProject(['a'], 0), undefined);
});

test('cost is whole pounds', () => {
  assert.equal(formatGbp(412.4), '£412');
  assert.equal(formatGbp(1300), '£1,300');
});

test('decisions take an optional "instead", bounded', () => {
  const ok = { ...validFile(), decisions: [{ title: 'Azure SQL', why: 'Passwordless sign-in.', instead: 'PostgreSQL Flexible Server.' }] };
  assert.deepEqual(validate(schema, ok), []);
  const bad = { ...validFile(), decisions: [{ title: 'Azure SQL', why: 'x', instead: 'short' }] };
  assert.match(validate(schema, bad).join('\n'), /instead/);
});

test('diagram text: diagram_alt first, else the request path and services', () => {
  const alt = 'The WAF fronts two App Service slots; the app reaches Azure SQL over a private endpoint.';
  assert.equal(diagramDescription({ diagram_alt: alt, services: ['x'] }), alt);
  assert.equal(
    diagramDescription({ flow: ['App Gateway WAF', 'App Service slots'], services: ['Azure SQL', 'Key Vault'] }),
    'Request path: App Gateway WAF → App Service slots. Services: Azure SQL, Key Vault.',
  );
  assert.equal(diagramDescription({ services: ['Azure SQL'] }), 'Services: Azure SQL.');
});

test('diagram_alt is optional and bounded', () => {
  assert.deepEqual(validate(schema, { ...validFile(), diagram_alt: 'x'.repeat(60) }), []);
  assert.match(validate(schema, { ...validFile(), diagram_alt: 'too short' }).join('\n'), /diagram_alt/);
});
