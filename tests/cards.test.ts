import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardTags, deploysWithGitLab, hueFor, projectServiceKeys, serviceFilters, serviceKey, shortLabel } from '../src/lib/site/cards.ts';
import { validate } from '../src/lib/portfolio/validate.ts';
import { schema, validFile } from './helpers.ts';

test('hues cycle teal, violet, blue', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(hueFor), ['teal', 'violet', 'blue', 'teal', 'violet']);
});

test('cards show the IaC tool then short service names, at most four, GitLab on its own line', () => {
  const p = {
    stack: ['Terraform', 'Azure', 'Node.js', 'GitLab CI/CD'],
    services: ['Azure App Service', 'Application Gateway WAF v2', 'Azure SQL Database', 'Key Vault'],
  };
  assert.equal(deploysWithGitLab(p), true);
  assert.deepEqual(cardTags(p), ['Terraform', 'App Service', 'WAF v2', 'Azure SQL']);
  assert.equal(deploysWithGitLab({ stack: ['Terraform'] }), false);
  assert.deepEqual(cardTags({ stack: ['Azure'], services: ['Cosmos DB'] }), ['Cosmos DB']);
  assert.equal(shortLabel('Something New'), 'Something New');
});

test('service filters are short groups, counted once per project', () => {
  const projects = [
    { services: ['Azure App Service', 'Deployment slots', 'Application Gateway WAF v2', 'Private Endpoints'] },
    { services: ['Azure Event Hubs', 'Azure Synapse Analytics', 'Private Endpoints'] },
    { services: ['Azure OpenAI', 'Azure AI Search', 'Azure App Service'] },
  ];
  assert.deepEqual(serviceFilters(projects), [
    { key: 'app', label: 'App Service', count: 2 },
    { key: 'data', label: 'Data & analytics', count: 1 },
    { key: 'pe', label: 'Private Endpoints', count: 2 },
    { key: 'waf', label: 'Application Gateway WAF', count: 1 },
    { key: 'ai', label: 'Azure OpenAI', count: 1 },
  ]);
  assert.equal(projectServiceKeys(projects[0]), 'app pe waf');
  assert.equal(serviceFilters([]).length, 0);
});

test('a group every project uses gets no chip; ungrouped services get none either', () => {
  assert.deepEqual(serviceFilters([{ services: ['Private Endpoints'] }, { services: ['Private Endpoints', 'Cosmos DB'] }]), []);
});

test('service keys are safe for data attributes', () => {
  assert.equal(serviceKey('Application Gateway (WAF v2)'), 'application-gateway-waf-v2');
  assert.match(projectServiceKeys({ services: ['Azure App Service', 'App Service'] }), /^[a-z ]+$/);
  assert.equal(projectServiceKeys({ services: ['Azure App Service', 'App Service'] }), 'app');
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
    facts: [{ label: 'Budget' }, { label: 'a', value: 'b' }, { label: 'a', value: 'b' }, { label: 'a', value: 'b' }, { label: 'a', value: 'b' }],
  }).join('\n');
  assert.match(errors, /\/flow: must have at least 2 items/);
  assert.match(errors, /\/facts: must have at most 4 items/);
  assert.match(errors, /\/facts\/0: missing required property "value"/);
});
