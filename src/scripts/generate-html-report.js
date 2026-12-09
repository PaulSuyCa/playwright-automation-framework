const fs = require('node:fs');
const path = require('node:path');
const reporter = require('multiple-cucumber-html-reporter');

const root = path.resolve(__dirname, '../..', 'reports');
const browsers = ['chromium', 'firefox', 'webkit'];
const selected = process.env.BROWSER?.trim().toLowerCase();
if (selected !== undefined && !browsers.includes(selected)) {
  throw new Error('Unsupported browser for reporting');
}
const available = (selected ? [selected] : browsers).filter(browser =>
  fs.existsSync(path.join(root, browser, 'cucumber-report.json'))
);
if (!available.length) throw new Error('No Cucumber JSON reports found.');

for (const browser of available) {
  const dir = path.join(root, browser);
  const reportPath = path.join(dir, 'html');
  fs.rmSync(reportPath, { recursive: true, force: true });
  reporter.generate({
    jsonDir: dir,
    reportPath,
    reportName: 'Reporte de Pruebas - ' + browser,
    pageTitle: 'Reporte SauceDemo',
    displayDuration: true,
    customData: {
      title: 'Información de ejecución',
      data: [
        { label: 'Motor Playwright', value: browser },
        { label: 'Fecha del reporte', value: new Date().toISOString() }
      ]
    }
  });
}
