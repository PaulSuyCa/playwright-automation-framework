const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { scenarioDetails } = require('../../scripts/execution-summary');
const { consolidate } = require('../../scripts/consolidate-ci-report');

function fixture(root, browser, runId = '123', html = true, status = 'passed') {
  const reports = path.join(root, 'cucumber-' + browser, 'reports');
  const dir = path.join(reports, browser, 'html');
  fs.mkdirSync(dir, { recursive: true });
  const json = [{ name: 'Login', elements: [{ type: 'scenario', name: 'Login', steps: [{ result: { status } }] }] }];
  fs.writeFileSync(path.join(reports, browser, 'cucumber-report.json'), JSON.stringify(json));
  fs.writeFileSync(path.join(reports, 'execution.json'), JSON.stringify({
    id: browser, workflowRunId: runId, tag: '@SauceDemo', browsers: [browser],
    startedAt: '2026-01-01T00:00:00.000Z', finishedAt: '2026-01-01T00:00:01.000Z',
    results: [{ browser, outcome: status === 'passed' ? 'Passed' : 'Failed', scenarios: 1, details: scenarioDetails(json), elapsedMs: 1000 }]
  }));
  if (html) fs.writeFileSync(path.join(dir, 'index.html'), '<html>Detail</html>');
}
function withTemp(fn) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ci-consolidate-'));
  try { fn(path.join(root, 'input'), path.join(root, 'output')); }
  finally { fs.rmSync(root, { recursive: true, force: true }); }
}
test('combines the three matching browser artifacts with real detail links', () => withTemp((input, output) => {
  for (const browser of ['chromium', 'firefox', 'webkit']) fixture(input, browser);
  const s = consolidate(input, output, '123');
  assert.equal(s.total, 3);
  assert.equal(s.passed, 3);
  assert.equal(s.success, true);
  const html = fs.readFileSync(path.join(output, 'reports', 'index.html'), 'utf8');
  assert.match(html, /APROBADO/);
  for (const browser of ['chromium', 'firefox', 'webkit']) {
    assert.ok(html.includes(browser + '/html/index.html'));
    assert.ok(fs.existsSync(path.join(output, 'reports', browser, 'html', 'index.html')));
  }
}));
test('missing or foreign workflow artifacts produce incomplete results', () => withTemp((input, output) => {
  fixture(input, 'chromium');
  fixture(input, 'firefox', '456');
  const s = consolidate(input, output, '123');
  assert.equal(s.total, 1);
  assert.equal(s.complete, false);
  assert.equal(s.success, false);
  const html = fs.readFileSync(path.join(output, 'reports', 'index.html'), 'utf8');
  assert.match(html, /INCOMPLETO/);
  assert.ok(!html.includes('firefox/html/index.html'));
}));
test('missing HTML prevents successful consolidation without changing scenario counts', () => withTemp((input, output) => {
  fixture(input, 'chromium', '123', false);
  fixture(input, 'firefox');
  fixture(input, 'webkit');
  const s = consolidate(input, output, '123');
  assert.equal(s.total, 3);
  assert.equal(s.passed, 3);
  assert.equal(s.success, false);
  assert.match(fs.readFileSync(path.join(output, 'reports', 'index.html'), 'utf8'), /Incidencias de reporting/);
}));
test('failed scenarios remain failed and controlled evidence is excluded', () => withTemp((input, output) => {
  fixture(input, 'chromium', '123', true, 'failed');
  fixture(input, 'firefox');
  fixture(input, 'webkit');
  fs.mkdirSync(path.join(input, 'cucumber-evidence-validation'), { recursive: true });
  const s = consolidate(input, output, '123');
  assert.equal(s.total, 3);
  assert.equal(s.failed, 1);
  assert.equal(s.success, false);
}));
