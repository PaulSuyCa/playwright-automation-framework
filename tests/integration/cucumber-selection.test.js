const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { countScenarios } = require('../../scripts/run-bdd');

const root = path.resolve(__dirname, '../..');
const cli = path.join(root, 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js');

function dryRun(tag) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bdd-selection-'));
  try {
    const report = path.join(dir, 'report.json');
    const result = spawnSync(process.execPath, [
      cli, '--config', 'cucumber.cjs', '--dry-run',
      '--format', 'json:"' + report + '"', '--tags=' + tag
    ], { cwd: root, encoding: 'utf8', timeout: 60_000 });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
    return countScenarios(JSON.parse(fs.readFileSync(report, 'utf8')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('configured regression selects all six scenarios', () => {
  assert.equal(dryRun('@SauceDemo'), 6);
});
test('compound tag expression excludes the locked-user scenario', () => {
  assert.equal(dryRun('@Login and not @LoginError'), 2);
});
test('checkout tag selects only its own scenario', () => {
  assert.equal(dryRun('@Checkout'), 1);
});
test('an unmatched tag selects no scenarios in Cucumber', () => {
  assert.equal(dryRun('@FrameworkSelectionNoMatch'), 0);
});

test('an unmatched tag fails the real runner without launching a browser', {
  skip: process.env.GITHUB_ACTIONS !== 'true' || process.env.VALIDATE_EMPTY_SELECTION !== 'true'
}, () => {
  const result = spawnSync(process.execPath, [
    path.join(root, 'scripts', 'run-bdd.js'),
    '--browser', 'chromium', '--tags', '@FrameworkSelectionNoMatch'
  ], { cwd: root, encoding: 'utf8', timeout: 60_000 });
  if (result.error) throw result.error;
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout + '\n' + result.stderr, /No scenarios matched the selected tag expression/);
  assert.equal(countScenarios(JSON.parse(fs.readFileSync(
    path.join(root, 'reports', 'chromium', 'cucumber-report.json'), 'utf8'
  ))), 0);
});
