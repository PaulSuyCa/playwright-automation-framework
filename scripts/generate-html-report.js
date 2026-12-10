const fs = require('node:fs');
const path = require('node:path');
const reporter = require('multiple-cucumber-html-reporter');
const { summarize, renderHtml } = require('./execution-summary');
const { shouldOpenReport, openReport } = require('./open-report');

const root = path.resolve(__dirname, '..', 'reports');
const manifest = path.join(root, 'execution.json');
if (!fs.existsSync(manifest)) throw new Error('No execution manifest found. Run the BDD tests first.');
const execution = JSON.parse(fs.readFileSync(manifest, 'utf8'));
const summary = summarize(execution);
const links = {};
let reportFailure = false;
for (const row of summary.rows) {
  const browser = row.browser;
  if (row.total === null || row.total === 0) continue;
  const dir = path.join(root, browser);
  const reportPath = path.join(dir, 'html');
  try {
    fs.rmSync(reportPath, { recursive: true, force: true });
    if (!fs.existsSync(path.join(dir, 'cucumber-report.json'))) throw new Error('Missing JSON report.');
    reporter.generate({
      jsonDir: dir,
      reportPath,
      reportName: 'Reporte de Pruebas - ' + browser,
      pageTitle: 'Reporte SauceDemo',
      displayDuration: true,
      disableLog: true,
      customData: {
        title: 'Información de ejecución',
        data: [
          { label: 'Motor Playwright', value: browser },
          { label: 'Inicio de ejecución', value: execution.startedAt },
          { label: 'Fecha del reporte', value: new Date().toISOString() }
        ]
      }
    });
    if (!fs.existsSync(path.join(reportPath, 'index.html'))) throw new Error('Missing generated HTML.');
    links[browser] = true;
  } catch (error) {
    console.error('Unable to generate report for ' + browser + ': ' + error.message);
    reportFailure = true;
  }
}
const indexPath = path.join(root, 'index.html');
fs.writeFileSync(indexPath, renderHtml(execution, links), 'utf8');
if (reportFailure) {
  console.error('\n[REPORTE] Generado con incidencias: reports/index.html');
} else {
  console.log('\n[REPORTE] Reporte consolidado generado: reports/index.html');
}
if (reportFailure) process.exitCode = 1;
if (shouldOpenReport()) {
  openReport(indexPath).catch(error => {
    // A GUI launch problem must not invalidate an already generated report.
    console.warn('[REPORTE] No se pudo abrir Chromium: ' + error.message);
    console.warn('[REPORTE] Abre reports/index.html desde tu navegador.');
  });
}
