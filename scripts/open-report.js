const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');

function shouldOpenReport(args = process.argv.slice(2), env = process.env) {
  return !args.includes('--no-open') &&
    env.GITHUB_ACTIONS !== 'true' &&
    !['true', '1'].includes(String(env.CI || '').toLowerCase());
}

function openReport(reportPath, {
  executablePath = () => require('@playwright/test').chromium.executablePath(),
  exists = fs.existsSync,
  launch = spawn
} = {}) {
  const executable = executablePath();
  if (!exists(executable)) {
    return Promise.reject(new Error('Chromium no está instalado. Ejecuta npx playwright install chromium.'));
  }
  // Open the browser explicitly, not the OS association for .html files.
  return new Promise((resolve, reject) => {
    const child = launch(executable, [
      '--no-first-run', '--no-default-browser-check', pathToFileURL(reportPath).href
    ], { detached: true, stdio: 'ignore', shell: false, windowsHide: true });
    child.once('error', reject);
    child.once('spawn', () => {
      child.unref();
      resolve();
    });
  });
}

module.exports = { shouldOpenReport, openReport };
