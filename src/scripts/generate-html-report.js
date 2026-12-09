const reporter = require('multiple-cucumber-html-reporter');

const browser = process.env.BROWSER || 'chromium';
if (!['chromium', 'firefox', 'webkit'].includes(browser)) {
  throw new Error('Unsupported browser for reporting');
}

reporter.generate({
  jsonDir: 'reports',
  reportPath: 'reports/html',
  reportName: 'Reporte de Pruebas',
  pageTitle: 'Reporte SauceDemo',
  displayDuration: true,
  customData: {
    title: 'Información de ejecución',
    data: [
      { label: 'Motor Playwright', value: browser },
      { label: 'Fecha', value: new Date().toISOString() }
    ]
  }
});
