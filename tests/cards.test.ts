import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardTags, deploysWithGitLab, hueFor, projectServiceKeys, serviceFilters, serviceKey } from '../src/lib/site/cards.ts';
import { validate } from '../src/lib/portfolio/validate.ts';
import { schema, validFile } from './helpers.ts';

test('hues cycle teal, violet, blue', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(hueFor), ['teal', 'violet', 'blue', 'teal', 'violet']);
});

test('cards show at most four chips and move GitLab CI/CD to its own line', () => {
  const p = { stack: ['Terraform', 'GitLab CI/CD', 'Azure OpenAI', 'AI Search', 'Entra ID', 'Key Vault'] };
  assert.equal(deploysWithGitLab(p), true);
  assert.deepEqual(cardTags(p), ['Terraform', 'Azure OpenAI', 'AI Search', 'Entra ID']);
  assert.equal(deploysWithGitLab({ stack: ['Terraform'] }), false);
});

test('service filters count each project once, most used first', () => {
  const filters = serviceFilters([
    { services: ['App Service', 'Private Endpoints', 'Key Vault', 'Key Vault'] },
    { services: ['Event Hubs', 'Private Endpoints', 'Key Vault'] },
    { services: ['Azure OpenAI', 'Private Endpoints'] },
  ]);
  assert.deepEqual(filters, [
    { key: 'key-vault', label: 'Key Vault', count: 2 },
    { key: 'app-service', label: 'App Service', count: 1 },
    { key: 'azure-openai', label: 'Azure OpenAI', count: 1 },
    { key: 'event-hubs', label: 'Event Hubs', count: 1 },
  ]);
  assert.equal(serviceFilters([]).length, 0);
});

test('a service every project uses gets no chip', () => {
  assert.deepEqual(serviceFilters([{ services: ['Private Endpoints'] }, { services: ['Private Endpoints'] }]), []);
});

test('service keys are safe for data attributes', () => {
  assert.equal(serviceKey('Application Gateway (WAF v2)'), 'application-gateway-waf-v2');
  assert.equal(projectServiceKeys({ services: ['App Service', 'App service'] }), 'app-service');
});

test('optional card fields validate', () => {
  const f = {
    ...validFile(),
    category: 'Data platform',
    flow: ['Event Hubs', 'Data Lake Gen2', 'Synapse serverless'],
    facts: [{ label: 'Scale', value: '1,200 vehicles, near real time' }],
  };
  assert.deepEqual(validate(schema, f), []);
});

test('optional card fields are bounded', () => {
  const errors = validate(schema, {
    ...validFile(),
    flow: ['Only one'],
    facts: [{ label: 'Budget' }, { label: 'a', value: 'b' }, { label: 'a', value: 'b' }, { label: 'a', value: 'b' }],
  }).join('\n');
  assert.match(errors, /\/flow: must have at least 2 items/);
  assert.match(errors, /\/facts: must have at most 3 items/);
  assert.match(errors, /\/facts\/0: missing required property "value"/);
});
