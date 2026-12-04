import { test } from 'node:test';
import assert from 'node:assert/strict';
import { budgetPercent, budgetShare, caseStudySections, codeLink, diagramDescription, formatGbp, formatUpdated, nextProject } from '../src/lib/site/case-study.ts';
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

test('updated date reads as a UK date from the last push', () => {
  assert.deepEqual(formatUpdated('2026-12-04T13:10:00Z'), { text: '4 December 2026', datetime: '2026-12-04' });
  assert.equal(formatUpdated('not a date'), null);
});

test('budget bar: whole percent, capped at 100, none without both numbers', () => {
  assert.equal(budgetShare({ cost_monthly_gbp: 341, budget_monthly_gbp: 550 }), 62);
  assert.equal(budgetShare({ cost_monthly_gbp: 700, budget_monthly_gbp: 550 }), 100);
  // The label keeps the real figure when the estimate is over budget.
  assert.equal(budgetPercent({ cost_monthly_gbp: 700, budget_monthly_gbp: 550 }), 127);
  assert.equal(budgetPercent({ cost_monthly_gbp: 341 }), null);
  assert.equal(budgetShare({ cost_monthly_gbp: 341 }), null);
  assert.equal(budgetShare({ cost_monthly_gbp: null as unknown as number, budget_monthly_gbp: 550 }), null);
});

test('decisions take an optional reason; pipeline and budget are optional and bounded', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const file = validFile() as Record<string, any>;
  file.decisions[0] = { ...file.decisions[0], reason: 'The budget is a hard limit.' };
  file.budget_monthly_gbp = 550;
  file.pipeline = { host: 'gitlab', url: 'https://gitlab.com/cypher04/azure_ai_assistant', stages: ['validate', 'plan', 'apply'] };
  assert.deepEqual(validate(schema, file), []);
  assert.notDeepEqual(validate(schema, { ...file, pipeline: { ...file.pipeline, stages: ['only'] } }), []);
  assert.notDeepEqual(validate(schema, { ...file, pipeline: { ...file.pipeline, url: 'http://example.com/x' } }), []);
  assert.notDeepEqual(validate(schema, { ...file, budget_monthly_gbp: 0 }), []);
  assert.notDeepEqual(validate(schema, { ...file, decisions: [{ ...file.decisions[0], reason: 'short' }] }), []);
});

test('updated date and its datetime agree on the London day', () => {
  // 23:30 UTC on 1 July is 00:30 on 2 July in London (BST).
  assert.deepEqual(formatUpdated('2026-07-01T23:30:00Z'), { text: '2 July 2026', datetime: '2026-07-02' });
});
