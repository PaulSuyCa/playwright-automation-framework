import type { Page } from 'playwright';
import { expect } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('https://www.saucedemo.com/');
  }

  async login(username: string, password: string): Promise<void> {
    await this.page.locator('#user-name').fill(username);
    await this.page.locator('#password').fill(password);
    await this.page.locator('#login-button').click();
  }

  async assertOnInventoryPage(): Promise<void> {
    await expect(this.page).toHaveURL('https://www.saucedemo.com/inventory.html');
    await expect(this.page.locator('[data-test="title"]')).toHaveText('Products');
  }

  async assertLoginErrorMessage(expected: string): Promise<void> {
    const error = this.page.locator('[data-test="error"]');
    await expect(error).toBeVisible();
    await expect(error).toHaveText(expected);
    await expect(this.page).toHaveURL('https://www.saucedemo.com/');
    await expect(this.page.locator('#login-button')).toBeVisible();
  }
}
