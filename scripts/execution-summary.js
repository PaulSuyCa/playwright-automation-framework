const BROWSERS = ['chromium', 'firefox', 'webkit'];

function scenarioDetails(report) {
  return report.flatMap(feature => (feature.elements || [])
    .filter(element => element.type === 'scenario')
    .map(element => {
      const statuses = (element.steps || []).map(step => step.result?.status);
      return {
        feature: String(feature.name || ''),
        name: String(element.name || ''),
        status: statuses.includes('failed') ? 'Failed'
          : statuses.length > 0 && statuses.every(status => status === 'passed') ? 'Passed'
          : 'Other'
      };
    }));
}

function summarize(execution) {
  if (!Array.isArray(execution.browsers) || !execution.browsers.length ||
      new Set(execution.browsers).size !== execution.browsers.length ||
      execution.browsers.some(browser => !BROWSERS.includes(browser)) ||
      !Array.isArray(execution.results)) {
    throw new Error('Invalid execution manifest.');
  }
  const rows = execution.browsers.map(browser => {
    const result = execution.results.find(item => item.browser === browser);
    const details = Array.isArray(result?.details) && result.scenarios === result.details.length
      ? result.details : null;
    return {
      browser,
      outcome: result?.outcome || 'Not run',
      elapsedMs: result?.elapsedMs ?? null,
      details,
      total: details === null ? null : details.length,
      passed: details === null ? null : details.filter(item => item.status === 'Passed').length,
      failed: details === null ? null : details.filter(item => item.status === 'Failed').length,
      other: details === null ? null : details.filter(item => item.status !== 'Passed' && item.status !== 'Failed').length
    };
  });
  const totals = { total: 0, passed: 0, failed: 0, other: 0 };
  for (const row of rows) {
    if (row.total !== null) for (const key of Object.keys(totals)) totals[key] += row[key];
  }
  const complete = Boolean(execution.finishedAt) && rows.every(row => row.total !== null);
  const success = complete && !(execution.reportingIssues || []).length && rows.every(row => row.outcome === 'Passed' && row.total > 0 && row.passed === row.total);
  return { rows, ...totals, complete, success };
}

function formatConsoleSummary(execution) {
  const s = summarize(execution);
  const n = value => value === null ? '-' : String(value);
  const seconds = value => value === null ? '-' : (value / 1000).toFixed(1) + ' s';
  const lines = [
    '',
    '================ RESUMEN DE EJECUCION ================',
    'Navegador   Estado        Total   OK    Fallo  Otros  Tiempo',
    ...s.rows.map(row => [
      row.browser.padEnd(11),
      ({ Passed: 'OK', Failed: 'FALLO', 'No scenarios': 'SIN CASOS', 'Not run': 'PENDIENTE' }[row.outcome] || row.outcome).padEnd(13),
      n(row.total).padStart(5), n(row.passed).padStart(5), n(row.failed).padStart(6),
      n(row.other).padStart(6), seconds(row.elapsedMs).padStart(8)
    ].join(' ')),
    '------------------------------------------------------',
    'Escenarios registrados: ' + s.total + ' | OK: ' + s.passed + ' | Fallo: ' + s.failed + ' | Otros: ' + s.other,
    'Resultado: ' + (s.success ? 'APROBADO' : s.complete ? 'NO APROBADO' : 'INCOMPLETO'),
    'Duracion total: ' + seconds(execution.elapsedMs),
    'Generar reporte: npm run report',
    'Abrir: reports/index.html',
    '======================================================'
  ];
  return lines.join('\n');
}

const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

function renderHtml(execution, links = {}) {
  const s = summarize(execution);
  const n = value => value === null ? '—' : escape(value);
  const seconds = value => value === null || value === undefined ? '—' : (value / 1000).toFixed(1) + ' s';
  const status = s.success ? 'APROBADO' : s.complete ? 'NO APROBADO' : 'INCOMPLETO';
  const table = s.rows.map(row => '<tr><td><strong>' + escape(row.browser) + '</strong></td><td>' +
    escape(row.outcome) + '</td><td>' + n(row.total) + '</td><td>' + n(row.passed) + '</td><td>' +
    n(row.failed) + '</td><td>' + n(row.other) + '</td><td>' + seconds(row.elapsedMs) + '</td><td>' +
    (links[row.browser] ? '<a href="' + row.browser + '/html/index.html">Ver detalle →</a>' : 'No disponible') + '</td></tr>').join('');
  const details = s.rows.map(row => '<section><h2>' + escape(row.browser) + '</h2>' +
    (row.details === null ? '<p>Sin datos de escenarios.</p>' : row.details.length === 0 ? '<p>No se seleccionaron escenarios.</p>' :
      '<table><thead><tr><th>Funcionalidad</th><th>Escenario</th><th>Resultado</th></tr></thead><tbody>' +
      row.details.map(item => '<tr><td>' + escape(item.feature) + '</td><td>' + escape(item.name) +
        '</td><td class="' + (item.status === 'Passed' ? 'ok' : item.status === 'Failed' ? 'fail' : 'muted') +
        '">' + escape(item.status) + '</td></tr>').join('') + '</tbody></table>') + '</section>').join('');
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Playwright Cucumber | Resumen de ejecución</title><style>' +
    'body{font:15px system-ui,sans-serif;color:#172638;background:#f1f5f9;margin:0}main{max-width:1160px;margin:auto;padding:28px 20px}header{background:#142b45;color:white;padding:24px;border-radius:12px}h1{margin:0 0 8px;font-size:27px}h2{font-size:19px;margin:0 0 14px}p{line-height:1.5}.meta{color:#cbd5e1;overflow-wrap:anywhere}.status{font-weight:700}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:20px 0}.card,section{background:white;border:1px solid #dbe3ec;border-radius:10px;padding:18px}.card strong{display:block;font-size:27px;margin-top:8px}section{margin:16px 0;overflow-x:auto}table{width:100%;border-collapse:collapse;min-width:520px}th,td{padding:11px;text-align:left;border-bottom:1px solid #e4e9f0}th{background:#f1f5f9;font-size:12px;text-transform:uppercase}a{color:#075985}.ok{color:#166534;font-weight:bold}.fail{color:#b91c1c;font-weight:bold}.muted{color:#64748b}footer{color:#64748b;font-size:12px}</style></head><body><main>' +
    '<header><h1>Resumen de ejecución BDD</h1><div class="status">' + status + '</div><p class="meta">Tags: ' + escape(execution.tag) +
    ' · Inicio: ' + escape(execution.startedAt) + ' · Fin: ' + escape(execution.finishedAt || 'No registrado') +
    '<br>ID: ' + escape(execution.id) + '</p></header><div class="cards">' +
    [['Escenarios registrados',s.total],['Aprobados',s.passed],['Fallidos',s.failed],['Otros',s.other],['Duración',seconds(execution.elapsedMs)]]
      .map(([label,value]) => '<div class="card">' + escape(label) + '<strong>' + escape(value) + '</strong></div>').join('') +
    '</div>' + ((execution.reportingIssues || []).length ? '<section><h2>Incidencias de reporting</h2><ul>' + execution.reportingIssues.map(issue => '<li>' + escape(issue) + '</li>').join('') + '</ul></section>' : '') + '<section><h2>Resultados por navegador</h2><p>' + (s.complete ? 'Resultados registrados para todos los navegadores seleccionados.' :
      'Ejecución incompleta: los totales incluyen únicamente los resultados disponibles.') +
    '</p><table><thead><tr><th>Navegador</th><th>Estado</th><th>Total</th><th>OK</th><th>Fallos</th><th>Otros</th><th>Duración</th><th>Reporte</th></tr></thead><tbody>' +
    table + '</tbody></table></section>' + details +
    '<footer>Otros incluye estados omitidos, indefinidos, pendientes o no verificables. Los fallos de tooling se reflejan en el estado del navegador. Los resultados corresponden exclusivamente a esta ejecución.</footer></main></body></html>';
}

module.exports = { scenarioDetails, summarize, formatConsoleSummary, renderHtml };
