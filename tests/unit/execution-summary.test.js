const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scenarioDetails, summarize, formatConsoleSummary, renderHtml } = require('../../scripts/execution-summary');

const report = [{ name: 'Login <script>', elements: [
  { type: 'background', steps: [{ result: { status: 'passed' } }] },
  { type: 'scenario', name: 'Valid', steps: [{ result: { status: 'passed' } }] },
  { type: 'scenario', name: 'Invalid', steps: [{ result: { status: 'failed' } }, { result: { status: 'skipped' } }] },
  { type: 'scenario', name: 'Skipped', steps: [{ result: { status: 'skipped' } }] }
]}];
const details = scenarioDetails(report);
const result = { browser: 'chromium', outcome: 'Failed', scenarios: 3, details, elapsedMs: 1200 };
const execution = { id: 'test', tag: '@Login', startedAt: 'start', finishedAt: 'end', elapsedMs: 1200, browsers: ['chromium'], results: [result] };

test('counts scenarios, never backgrounds, and distinguishes failure from other statuses', () => {
  assert.deepEqual(details.map(x => x.status), ['Passed', 'Failed', 'Other']);
  const s = summarize(execution);
  assert.deepEqual([s.total, s.passed, s.failed, s.other, s.success], [3, 1, 1, 1, false]);
});
test('only selected browsers contribute, even if another result exists', () => {
  const s = summarize({ ...execution, results: [result, { ...result, browser: 'firefox' }] });
  assert.equal(s.total, 3);
  assert.equal(s.rows.length, 1);
});
test('unavailable or interrupted results cannot look successful', () => {
  const s = summarize({ ...execution, browsers: ['chromium', 'webkit'], results: [result] });
  assert.equal(s.complete, false);
  assert.equal(s.rows[1].total, null);
  assert.match(formatConsoleSummary({ ...execution, finishedAt: null }), /INCOMPLETO/);
});
test('empty selection is not approved and true success requires all recorded scenarios to pass', () => {
  assert.equal(summarize({ ...execution, results: [{ ...result, outcome: 'No scenarios', scenarios: 0, details: [] }] }).success, false);
  assert.equal(summarize({ ...execution, results: [{ ...result, outcome: 'Passed', scenarios: 1, details: [details[0]] }] }).success, true);
});
test('HTML safely escapes scenario data and links only available browser detail', () => {
  const html = renderHtml(execution, { chromium: true });
  assert.match(html, /Login &lt;script&gt;/);
  assert.ok(!html.includes('Login <script>'));
  assert.match(html, /chromium\/html\/index\.html/);
  assert.ok(!html.includes('firefox/html/index.html'));
  assert.match(html, /NO APROBADO/);
});
test('rejects unrecognized and repeated browsers', () => {
  assert.throws(() => summarize({ ...execution, browsers: ['../'] }));
  assert.throws(() => summarize({ ...execution, browsers: ['chromium', 'chromium'] }));
});
