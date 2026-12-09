const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseArgs, countScenarios } = require('./run-bdd');

test('default regression uses Chromium and the main tag', () => {
  assert.deepEqual(parseArgs([], {}), { browsers: ['chromium'], tag: '@SauceDemo' });
});
test('explicit browser overrides environment and local/all profiles are bounded', () => {
  assert.deepEqual(parseArgs(['--browser', 'local'], { BROWSER: 'webkit' }).browsers, ['chromium', 'firefox']);
  assert.deepEqual(parseArgs(['--browser', 'all'], {}).browsers, ['chromium', 'firefox', 'webkit']);
});
test('accepts tag expressions as a single argument and legacy positional tags', () => {
  assert.equal(parseArgs(['--tags', '@Login and not @LoginError'], {}).tag, '@Login and not @LoginError');
  assert.equal(parseArgs(['--require-tag', '@Checkout'], {}).tag, '@Checkout');
});
test('rejects invalid browsers, missing and empty tags, duplicate tags and unexpected flags', () => {
  for (const args of [
    ['--browser', '../'], ['--browser'], ['--require-tag'], ['--tags'], ['--tags', ' '],
    ['--tags', '--dry-run'], ['@Login', '@Checkout'], ['--retry', '2']
  ]) {
    assert.throws(() => parseArgs(args, {}));
  }
  assert.throws(() => parseArgs([], { BROWSER: 'invalid' }));
});
test('counts scenarios without counting backgrounds and detects empty results', () => {
  assert.equal(countScenarios([{ elements: [{ type: 'background' }, { type: 'scenario' }] }]), 1);
  assert.equal(countScenarios([]), 0);
  assert.throws(() => countScenarios({}));
});
