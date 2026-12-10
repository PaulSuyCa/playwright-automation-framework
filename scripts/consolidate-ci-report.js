const fs = require('node:fs');
const path = require('node:path');
const { scenarioDetails, summarize, renderHtml } = require('./execution-summary');

const browsers = ['chromium', 'firefox', 'webkit'];
const tag = '@SauceDemo';
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const validDate = value => typeof value === 'string' && Number.isFinite(Date.parse(value));

function consolidate(inputDir, outputDir, runId) {
  if (!runId || !/^\d+$/.test(runId)) throw new Error('A valid GitHub workflow run ID is required.');
  const reportsDir = path.join(outputDir, 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });
  const execution = {
    id: 'github-run-' + runId, workflowRunId: runId, tag, browsers: [...browsers],
    startedAt: null, finishedAt: null, elapsedMs: null, results: [], reportingIssues: []
  };
  const starts = [], ends = [], links = {};
  for (const browser of browsers) {
    const artifact = path.join(inputDir, 'cucumber-' + browser);
    const sourceReports = path.join(artifact, 'reports');
    const sourceBrowser = path.join(sourceReports, browser);
    try {
      const source = readJson(path.join(sourceReports, 'execution.json'));
      if (source.workflowRunId !== runId || source.tag !== tag ||
          source.browsers?.length !== 1 || source.browsers[0] !== browser ||
          source.results?.length !== 1 || source.results[0].browser !== browser ||
          !validDate(source.startedAt) || !validDate(source.finishedAt) ||
          Date.parse(source.finishedAt) < Date.parse(source.startedAt)) {
        throw new Error('Execution manifest does not match this workflow run and browser.');
      }
      const result = source.results[0];
      if (!['Passed', 'Failed', 'No scenarios'].includes(result.outcome) ||
          !Number.isFinite(result.elapsedMs) || result.elapsedMs < 0) {
        throw new Error('Invalid browser result.');
      }
      if (result.details !== null) {
        const details = scenarioDetails(readJson(path.join(sourceBrowser, 'cucumber-report.json')));
        if (result.scenarios !== details.length || JSON.stringify(result.details) !== JSON.stringify(details)) {
          throw new Error('Manifest and Cucumber JSON do not agree.');
        }
      }
      execution.results.push(result);
      starts.push(Date.parse(source.startedAt));
      ends.push(Date.parse(source.finishedAt));
      if (fs.existsSync(sourceBrowser)) {
        fs.cpSync(sourceBrowser, path.join(reportsDir, browser), { recursive: true });
      }
      const screenshots = path.join(artifact, 'screenshots', browser);
      if (fs.existsSync(screenshots)) {
        fs.mkdirSync(path.join(outputDir, 'screenshots'), { recursive: true });
        fs.cpSync(screenshots, path.join(outputDir, 'screenshots', browser), { recursive: true });
      }
      links[browser] = result.scenarios > 0 && fs.existsSync(path.join(sourceBrowser, 'html', 'index.html'));
      if (result.scenarios > 0 && !links[browser]) {
        execution.reportingIssues.push(browser + ': no se encontró el reporte HTML individual.');
      }
    } catch (error) {
      execution.reportingIssues.push(browser + ': ' + error.message);
    }
  }
  if (starts.length) execution.startedAt = new Date(Math.min(...starts)).toISOString();
  if (ends.length === browsers.length) {
    execution.finishedAt = new Date(Math.max(...ends)).toISOString();
    // Wall-clock span between the first browser execution and the last completion.
    execution.elapsedMs = Math.max(...ends) - Math.min(...starts);
  }
  fs.writeFileSync(path.join(reportsDir, 'execution.json'), JSON.stringify(execution, null, 2) + '\n');
  fs.writeFileSync(path.join(reportsDir, 'index.html'), renderHtml(execution, links), 'utf8');
  return summarize(execution);
}

if (require.main === module) {
  try {
    const output = path.resolve('ci-consolidated');
    // This is a dedicated generated directory, never the local reports directory.
    fs.rmSync(output, { recursive: true, force: true });
    const result = consolidate(path.resolve('ci-artifacts'), output, process.env.GITHUB_RUN_ID);
    const lines = [
      '## Reporte consolidado de regresión BDD',
      '',
      '| Navegador | Estado | Total | OK | Fallos | Otros |',
      '| --- | --- | ---: | ---: | ---: | ---: |',
      ...result.rows.map(row => '| ' + [row.browser, row.outcome, row.total, row.passed, row.failed, row.other]
        .map(value => value ?? 'No disponible').join(' | ') + ' |'),
      '',
      'Escenarios registrados: ' + result.total + ' | OK: ' + result.passed + ' | Fallos: ' + result.failed + ' | Otros: ' + result.other,
      '',
      'Resultado: ' + (result.success ? 'APROBADO' : result.complete ? 'NO APROBADO' : 'INCOMPLETO'),
      '',
      'Artefacto: cucumber-consolidated (reports/index.html).',
      ''
    ];
    console.log(lines.join('\n'));
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
    if (!result.success) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { consolidate };
