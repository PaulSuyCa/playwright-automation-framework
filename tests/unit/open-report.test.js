const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { shouldOpenReport, openReport } = require('../../scripts/open-report');

test('opens locally but never opens a browser in CI or with --no-open', () => {
  assert.equal(shouldOpenReport([], {}), true);
  assert.equal(shouldOpenReport(['--no-open'], {}), false);
  assert.equal(shouldOpenReport([], { GITHUB_ACTIONS: 'true' }), false);
  assert.equal(shouldOpenReport([], { CI: 'true' }), false);
  assert.equal(shouldOpenReport([], { CI: '1' }), false);
});
test('launches Chromium directly using a file URL without shell interpolation', async () => {
  const file = path.resolve('report with spaces', 'index.html');
  const browser = path.resolve('browser with spaces', 'chromium');
  let unref = false;
  await openReport(file, {
    executablePath: () => browser,
    exists: () => true,
    launch: (executable, args, options) => {
      assert.equal(executable, browser);
      assert.equal(args.at(-1), pathToFileURL(file).href);
      assert.ok(args.includes('--new-window'));
      assert.ok(args.includes('--user-data-dir=' + path.resolve(__dirname, '../..', '.playwright', 'report-browser-profile')));
      assert.equal(options.shell, false);
      assert.equal(options.detached, true);
      const child = new EventEmitter();
      child.unref = () => { unref = true; };
      queueMicrotask(() => child.emit('spawn'));
      return child;
    }
  });
  assert.equal(unref, true);
});
test('reports missing Chromium without trying to launch another program', async () => {
  await assert.rejects(openReport('index.html', {
    executablePath: () => 'missing',
    exists: file => file !== 'missing',
    launch: () => assert.fail('unexpected launch')
  }), /Chromium no está instalado/);
});
test('reports browser launch errors', async () => {
  await assert.rejects(openReport('index.html', {
    executablePath: () => 'chromium',
    exists: () => true,
    launch: () => {
      const child = new EventEmitter();
      queueMicrotask(() => child.emit('error', new Error('launch failed')));
      return child;
    }
  }), /launch failed/);
});

test('reports missing HTML before resolving or launching the browser', async () => {
  await assert.rejects(openReport('index.html', {
    executablePath: () => assert.fail('unexpected executable lookup'),
    exists: () => false,
    launch: () => assert.fail('unexpected launch')
  }), /No se encontró el reporte consolidado/);
});
test('turns synchronous executable resolution errors into a rejected promise', async () => {
  await assert.rejects(openReport('index.html', {
    executablePath: () => { throw new Error('lookup failed'); },
    exists: () => true,
    launch: () => assert.fail('unexpected launch')
  }), /lookup failed/);
});
