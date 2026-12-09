import type { Page } from 'playwright';
import { expect } from '@playwright/test';

export class CartPage {
  constructor(private readonly page: Page) {}

  async assertOpened(): Promise<void> {
    await expect(this.page.locator('[data-test="title"]')).toHaveText('Your Cart');
  }

  async assertItemCount(count: number): Promise<void> {
    await expect(this.page.locator('.cart_item')).toHaveCount(count);
  }

  async assertProduct(productName: string): Promise<void> {
    const product = this.page.locator('.cart_item').getByText(productName, { exact: true });
    await expect(product).toBeVisible();
  }

  async proceedToCheckout(): Promise<void> {
    await this.page.locator('button[data-test="checkout"]').click();
  }
}
