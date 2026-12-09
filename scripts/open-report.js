const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const profileDir = path.resolve(__dirname, '..', '.playwright', 'report-browser-profile');

function shouldOpenReport(args = process.argv.slice(2), env = process.env) {
  return !args.includes('--no-open') &&
    env.GITHUB_ACTIONS !== 'true' &&
    !['true', '1'].includes(String(env.CI || '').toLowerCase());
}

async function openReport(reportPath, {
  executablePath = () => require('@playwright/test').chromium.executablePath(),
  exists = fs.existsSync,
  launch = spawn
} = {}) {
  const report = path.resolve(reportPath);
  if (!exists(report)) {
    throw new Error('No se encontró el reporte consolidado.');
  }
  const executable = executablePath();
  if (!exists(executable)) {
    throw new Error('Chromium no está instalado. Ejecuta npx playwright install chromium.');
  }
  // Use a dedicated persistent profile, outside generated reports, so personal
  // browser sessions are not affected and a repeated report can open a new window.
  // Chromium creates the profile directory if it does not exist.
  return new Promise((resolve, reject) => {
    const child = launch(executable, [
      '--user-data-dir=' + profileDir,
      '--new-window',
      '--no-first-run',
      '--no-default-browser-check',
      pathToFileURL(report).href
    ], { detached: true, stdio: 'ignore', shell: false });
    child.once('error', reject);
    child.once('spawn', () => {
      child.unref();
      resolve();
    });
  });
}

module.exports = { shouldOpenReport, openReport };
