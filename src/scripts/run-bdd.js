const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '../..');
const BROWSERS = ['chromium', 'firefox', 'webkit'];

function parseArgs(args, env = process.env) {
  let browser = env.BROWSER ?? 'chromium';
  let tag;
  let requireTag = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--browser') {
      if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error('Missing browser.');
      browser = args[++i];
    } else if (arg === '--require-tag') {
      requireTag = true;
    } else if (arg === '--tags') {
      if (tag !== undefined || args[i + 1] === undefined) throw new Error('Specify one tag expression.');
      tag = args[++i];
    } else if (!arg.startsWith('-') && tag === undefined) {
      // Preserve the existing test:<browser>:tag -- @Tag command.
      tag = arg;
    } else {
      throw new Error('Unsupported or duplicated runner argument: ' + arg);
    }
  }
  browser = browser.trim().toLowerCase();
  const browsers = browser === 'all' ? BROWSERS.slice()
    : browser === 'local' ? BROWSERS.slice(0, 2)
    : BROWSERS.includes(browser) ? [browser] : null;
  if (!browsers) throw new Error('Unsupported browser. Use chromium, firefox, webkit, local or all.');
  if (requireTag && tag === undefined) throw new Error('A tag expression is required.');
  tag = tag ?? '@SauceDemo';
  if (!tag.trim() || tag.trim().startsWith('-')) throw new Error('Invalid tag expression.');
  return { browsers, tag: tag.trim() };
}

function countScenarios(report) {
  if (!Array.isArray(report)) throw new Error('Invalid Cucumber JSON report.');
  return report.reduce((total, feature) => total + (Array.isArray(feature.elements)
    ? feature.elements.filter(element => element.type === 'scenario').length : 0), 0);
}

function runBrowser(browser, tag) {
  if (!BROWSERS.includes(browser)) throw new Error('Unsupported browser.');
  const reportDir = path.join(ROOT, 'reports', browser);
  const screenshotDir = path.join(ROOT, 'screenshots', browser);
  // Only remove the output of the selected browser, never the other browsers.
  fs.rmSync(reportDir, { recursive: true, force: true });
  fs.rmSync(screenshotDir, { recursive: true, force: true });
  fs.mkdirSync(reportDir, { recursive: true });
  const report = path.join('reports', browser, 'cucumber-report.json');
  const cli = path.join(ROOT, 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js');
  console.log('Running BDD regression on ' + browser);
  const result = spawnSync(process.execPath, [
    cli,
    '--require-module', 'ts-node/register',
    '--require', 'src/step-definitions/**/*.ts',
    '--require', 'src/support/**/*.ts',
    'src/features',
    '--format', 'progress',
    '--format', 'json:' + report,
    '--tags=' + tag
  ], {
    cwd: ROOT,
    env: { ...process.env, BROWSER: browser },
    stdio: 'inherit',
    shell: false
  });
  if (result.error) throw result.error;
  if (result.status !== 0) return false;
  const count = countScenarios(JSON.parse(fs.readFileSync(path.join(ROOT, report), 'utf8')));
  if (count === 0) {
    console.error('No scenarios matched the selected tag expression.');
    return false;
  }
  return true;
}

function main(args) {
  const { browsers, tag } = parseArgs(args);
  let success = true;
  for (const browser of browsers) {
    try {
      if (!runBrowser(browser, tag)) success = false;
    } catch (error) {
      console.error('Execution failed on ' + browser + ': ' + error.message);
      success = false;
    }
  }
  return success ? 0 : 1;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { parseArgs, countScenarios };
