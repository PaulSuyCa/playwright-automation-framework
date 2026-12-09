import { setWorldConstructor, World, setDefaultTimeout } from '@cucumber/cucumber';
import type { Browser, BrowserContext, Page } from 'playwright';
import type { LoginPage } from '../pages/LoginPage';
import type { InventoryPage } from '../pages/InventoryPage';
import type { CartPage } from '../pages/CartPage';
import type { CheckoutPage } from '../pages/CheckoutPage';

setDefaultTimeout(60_000);

/** Contexto aislado por escenario; los hooks administran su ciclo de vida. */
export class CustomWorld extends World {
  browser?: Browser;
  context?: BrowserContext;
  page!: Page;
  loginPage!: LoginPage;
  inventoryPage!: InventoryPage;
  cartPage!: CartPage;
  checkoutPage!: CheckoutPage;
}

setWorldConstructor(CustomWorld);
