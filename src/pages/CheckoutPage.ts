import type { Page } from 'playwright';
import { expect } from '@playwright/test';

export class CheckoutPage {
  constructor(private readonly page: Page) {}

  async fillInformation(firstName: string, lastName: string, postalCode: string): Promise<void> {
    await this.page.locator('input[data-test="firstName"]').fill(firstName);
    await this.page.locator('input[data-test="lastName"]').fill(lastName);
    await this.page.locator('input[data-test="postalCode"]').fill(postalCode);
    await this.page.locator('input[data-test="continue"]').click();
  }

  async finishOrder(): Promise<void> {
    await this.page.locator('button[data-test="finish"]').click();
  }

  async assertCheckout(confirmation: string): Promise<void> {
    await expect(this.page.locator('.complete-header')).toBeVisible();
    await expect(this.page.locator('.complete-header')).toHaveText(confirmation);
  }
}
