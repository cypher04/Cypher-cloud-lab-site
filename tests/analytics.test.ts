import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contentSecurityPolicy, goatcounterCode, goatcounterEndpoint } from '../src/lib/site/analytics.ts';

test('no code means no analytics and the same CSP as before', () => {
  assert.equal(goatcounterCode(undefined), null);
  assert.equal(goatcounterCode(''), null);
  assert.equal(
    contentSecurityPolicy(null),
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; font-src 'self'; base-uri 'self'; form-action 'self'",
  );
});

test('a valid code is normalised; anything that could break out of the URL is refused', () => {
  assert.equal(goatcounterCode(' Abiodun-Site '), 'abiodun-site');
  for (const bad of ['a.b', 'evil.com/x', '-abc', 'abc-', 'a b', 'x"y', 'a'.repeat(64)]) {
    assert.equal(goatcounterCode(bad), null, bad);
  }
});

test('with a code, CSP allows only gc.zgo.at and that site\'s endpoint', () => {
  const csp = contentSecurityPolicy('abiodun');
  assert.match(csp, /script-src 'self' https:\/\/gc\.zgo\.at;/);
  assert.match(csp, /connect-src 'self' https:\/\/abiodun\.goatcounter\.com;/);
  assert.match(csp, /img-src 'self' data: https:\/\/abiodun\.goatcounter\.com;/);
  assert.equal(goatcounterEndpoint('abiodun'), 'https://abiodun.goatcounter.com/count');
});
