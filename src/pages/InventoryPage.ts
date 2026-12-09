import type { Page } from 'playwright';
import { expect } from '@playwright/test';

export class InventoryPage {
  constructor(private readonly page: Page) {}

  async addProductToCart(product: string): Promise<void> {
    await this.page.locator('button[data-test="add-to-cart-' + product + '"]').click();
  }

  async openCart(): Promise<void> {
    await this.page.locator('.shopping_cart_link').click();
  }

  async assertCartCount(count: number): Promise<void> {
    const badge = this.page.locator('.shopping_cart_badge');
    if (count === 0) {
      await expect(badge).toHaveCount(0);
    } else {
      await expect(badge).toHaveText(String(count));
    }
  }
}
