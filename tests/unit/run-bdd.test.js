const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseArgs, countScenarios, executionResult, formatJobSummary } = require('../../scripts/run-bdd');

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

test('successful execution requires both a zero exit and at least one scenario', () => {
  const report = [{ elements: [{ type: 'scenario' }] }];
  assert.equal(executionResult('chromium', 0, report, 100).outcome, 'Passed');
  assert.equal(executionResult('firefox', 1, report, 100).outcome, 'Failed');
  assert.equal(executionResult('webkit', 0, [], 100).outcome, 'No scenarios');
});
test('missing report or interrupted process cannot produce a passing result', () => {
  assert.equal(executionResult('chromium', 0, null, 100).outcome, 'Failed');
  assert.equal(executionResult('firefox', null, null, 100).outcome, 'Failed');
  assert.throws(() => executionResult('unknown', 0, [], 100));
});
test('job summary reports actual browser outcomes and unavailable counts without inventing passing scenarios', () => {
  const results = [
    executionResult('chromium', 0, [{ elements: [{ type: 'scenario' }] }], 1250),
    executionResult('firefox', 1, null, 100),
    executionResult('webkit', 0, [], 500)
  ];
  const summary = formatJobSummary(results);
  assert.ok(summary.includes('| chromium | Passed | 1 | 1.3 s |'));
  assert.ok(summary.includes('| firefox | Failed | Unavailable | 0.1 s |'));
  assert.ok(summary.includes('| webkit | No scenarios | 0 | 0.5 s |'));
});
