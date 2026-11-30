import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from '../src/lib/portfolio/validate.ts';
import { schema, validFile } from './helpers.ts';

test('the example portfolio.json is valid', () => {
  assert.deepEqual(validate(schema, validFile()), []);
});

test('v1 fields scenario and review are no longer accepted', () => {
  const errors = validate(schema, { ...validFile(), scenario: 'Scenario brief: a fictional client.', review: {} }).join('\n');
  assert.match(errors, /unknown property "scenario"/);
  assert.match(errors, /unknown property "review"/);
});

test('problem is required', () => {
  const f = validFile();
  delete f.problem;
  assert.deepEqual(validate(schema, f), ['/: missing required property "problem"']);
});

test('reports a missing required property', () => {
  const f = validFile();
  delete f.summary;
  assert.deepEqual(validate(schema, f), ['/: missing required property "summary"']);
});

test('rejects unknown properties', () => {
  assert.match(validate(schema, { ...validFile(), team: 'x' }).join(), /unknown property "team"/);
});

test('rejects wrong types, bad enums, patterns and dates', () => {
  const errors = validate(schema, {
    ...validFile(),
    slug: 'Not A Slug',
    cost_monthly_gbp: '12',
    status: 'Done',
    diagram: 'docs/architecture.gif',
    problem: 'too short',
  });
  assert.equal(errors.length, 5, errors.join('\n'));
  assert.match(errors.join('\n'), /\/slug: must match/);
  assert.match(errors.join('\n'), /\/cost_monthly_gbp: expected number, got string/);
  assert.match(errors.join('\n'), /\/status: must be one of/);
  assert.match(errors.join('\n'), /\/diagram: must match/);
  assert.match(errors.join('\n'), /\/problem: must be at least 20 characters/);
});

test('checks array bounds, uniqueness and nested items', () => {
  const errors = validate(schema, {
    ...validFile(),
    stack: ['Terraform', 'Terraform'],
    highlights: ['only one'],
    decisions: [{ title: 'No why' }],
  });
  assert.match(errors.join('\n'), /\/stack: items must be unique/);
  assert.match(errors.join('\n'), /\/highlights: must have at least 2 items/);
  assert.match(errors.join('\n'), /\/decisions\/0: missing required property "why"/);
});

test('rejects a non-object document', () => {
  assert.deepEqual(validate(schema, []), ['/: expected object, got array']);
});

test('throws on a schema keyword it does not implement', () => {
  assert.throws(() => validate({ type: 'object', oneOf: [] }, {}), /Unsupported schema keyword "oneOf"/);
});

test('string lengths count code points, not UTF-16 units', () => {
  const name = (n: number) => ({ ...validFile(), name: '\u{1F329}'.repeat(n) });
  assert.match(validate(schema, name(2)).join(), /\/name: must be at least 3 characters/);
  assert.deepEqual(validate(schema, name(50)), []);
});

test('inherited property names are still rejected as unknown', () => {
  const doc = JSON.parse(`{"toString":"x","constructor":1,"__proto__":{}, "decisions":[{"title":"t","why":"w","valueOf":1}]}`);
  const errors = validate(schema, { ...validFile(), ...doc }).join('\n');
  assert.match(errors, /unknown property "toString"/);
  assert.match(errors, /unknown property "constructor"/);
  assert.match(errors, /\/decisions\/0: unknown property "valueOf"/);
});

test('code link is optional and checked when present', () => {
  assert.deepEqual(validate(schema, { ...validFile(), code: { host: 'gitlab', url: 'https://gitlab.com/someone/project', public: false } }), []);
  const errors = validate(schema, { ...validFile(), code: { host: 'bitbucket', url: 'http://evil.example/x', public: 'yes' } }).join('\n');
  assert.match(errors, /\/code\/host: must be one of/);
  assert.match(errors, /\/code\/url: must match/);
  assert.match(errors, /\/code\/public: expected boolean/);
});
