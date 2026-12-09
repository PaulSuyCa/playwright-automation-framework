const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const reporter = require('multiple-cucumber-html-reporter');

const root = path.resolve(__dirname, '../..');
const cli = path.join(root, 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js');
const config = 'tests/fixtures/evidence/cucumber.cjs';
const marker = 'FRAMEWORK_EXPECTED_EVIDENCE_FAILURE';

function collectPngAttachments(value, result = []) {
  if (Array.isArray(value)) {
    for (const item of value) collectPngAttachments(item, result);
  } else if (value && typeof value === 'object') {
    if ((value.mime_type === 'image/png' || value.mimeType === 'image/png') && typeof value.data === 'string') {
      result.push(Buffer.from(value.data, 'base64'));
    }
    for (const item of Object.values(value)) collectPngAttachments(item, result);
  }
  return result;
}

test('real Cucumber failure produces a PNG attachment and an HTML report', { timeout: 120_000 }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bdd-evidence-'));
  try {
    const jsonDir = path.join(dir, 'reports');
    fs.mkdirSync(jsonDir);
    const jsonPath = path.join(jsonDir, 'cucumber-report.json');
    const run = spawnSync(process.execPath, [
      cli, '--config', config, '--format', 'json:"' + jsonPath + '"'
    ], {
      cwd: root,
      env: {
        ...process.env,
        BROWSER: 'chromium',
        TS_NODE_PROJECT: path.join(root, 'tsconfig.json'),
        EVIDENCE_VALIDATION_SCREENSHOT_ROOT: path.join(dir, 'screenshots')
      },
      encoding: 'utf8',
      timeout: 90_000
    });
    if (run.error) throw run.error;
    const output = run.stdout + '\n' + run.stderr;
    assert.equal(run.status, 1, output);
    assert.ok(output.includes(marker), output);
    const json = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const scenarios = json.flatMap(feature => feature.elements || []).filter(element => element.type === 'scenario');
    assert.equal(scenarios.length, 1);
    const scenario = scenarios[0];
    assert.equal(scenario.name, 'Controlled assertion failure');
    assert.ok(scenario.steps.some(step =>
      step.result?.status === 'failed' && String(step.result.error_message || '').includes(marker)
    ), 'Expected intentional step failure in JSON');
    const screenshotDir = path.join(dir, 'screenshots', 'chromium');
    const screenshots = fs.readdirSync(screenshotDir).filter(name => name.endsWith('.png'));
    assert.equal(screenshots.length, 1);
    const image = fs.readFileSync(path.join(screenshotDir, screenshots[0]));
    assert.ok(image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])));
    assert.ok(collectPngAttachments(scenario).some(attachment => attachment.equals(image)),
      'The failed scenario must contain the same screenshot as a PNG attachment');

    const htmlDir = path.join(dir, 'html');
    reporter.generate({ jsonDir, reportPath: htmlDir, reportName: 'Controlled evidence validation' });
    assert.ok(fs.existsSync(path.join(htmlDir, 'index.html')));
    const htmlFiles = fs.readdirSync(htmlDir, { recursive: true }).filter(name => name.endsWith('.html'));
    assert.ok(htmlFiles.some(name => fs.readFileSync(path.join(htmlDir, name), 'utf8').includes('Controlled assertion failure')),
      'The generated HTML must contain the controlled scenario');

    if (process.env.GITHUB_ACTIONS === 'true') {
      // Keep the intentionally failing fixture separate from ordinary regression evidence.
      const artifact = path.join(root, 'evidence-validation');
      fs.rmSync(artifact, { recursive: true, force: true });
      fs.mkdirSync(artifact);
      fs.cpSync(jsonDir, path.join(artifact, 'reports'), { recursive: true });
      fs.cpSync(htmlDir, path.join(artifact, 'html'), { recursive: true });
      fs.cpSync(screenshotDir, path.join(artifact, 'screenshots'), { recursive: true });
      fs.writeFileSync(path.join(artifact, 'execution.log'), output);
    }
    console.log('Validated intentional failure, PNG attachment, and HTML evidence.');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
