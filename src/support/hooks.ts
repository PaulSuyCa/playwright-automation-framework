import { Before, After, Status } from '@cucumber/cucumber';
import { chromium, firefox, webkit } from 'playwright';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { CustomWorld } from './world';
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';

const browsers = { chromium, firefox, webkit };

Before(async function (this: CustomWorld) {
  const browser = (process.env.BROWSER ?? 'chromium').trim().toLowerCase();
  if (browser !== 'chromium' && browser !== 'firefox' && browser !== 'webkit') {
    throw new Error('BROWSER debe ser chromium, firefox o webkit.');
  }

  this.browser = await browsers[browser].launch({ headless: true });
  this.context = await this.browser.newContext();
  this.page = await this.context.newPage();
  this.loginPage = new LoginPage(this.page);
  this.inventoryPage = new InventoryPage(this.page);
  this.cartPage = new CartPage(this.page);
  this.checkoutPage = new CheckoutPage(this.page);
});

After(async function (this: CustomWorld, scenario) {
  try {
    if (scenario.result?.status === Status.FAILED && this.page && !this.page.isClosed()) {
      try {
        const browser = (process.env.BROWSER ?? 'chromium').trim().toLowerCase();
        const screenshotRoot = this.parameters?.screenshotRoot;
        const dir = path.resolve(typeof screenshotRoot === 'string' && screenshotRoot.length > 0
          ? screenshotRoot : 'screenshots', browser);
        await fs.mkdir(dir, { recursive: true });
        const name = scenario.pickle.name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
        const screenshot = await this.page.screenshot({
          path: path.join(dir, (name || 'scenario') + '-' + randomUUID() + '.png'),
          timeout: 10_000,
        });
        await this.attach(screenshot, 'image/png');
      } catch {
        // La evidencia es complementaria; no sustituye el error original del escenario.
        console.warn('[WARN] No se pudo adjuntar la captura del escenario fallido.');
      }
    }
  } finally {
    try {
      await this.context?.close();
    } finally {
      await this.browser?.close();
    }
  }
});
