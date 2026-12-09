import { When, Then } from '@cucumber/cucumber';
import type { CustomWorld } from '../support/world';

// Completar proceso de compra
When('completa el proceso de compra con los datos {string}, {string} y código postal {string}',
  async function (this: CustomWorld, firstName: string, lastName: string, postalCode: string) {
    await this.cartPage.proceedToCheckout();
    await this.checkoutPage.fillInformation(firstName, lastName, postalCode);
    await this.checkoutPage.finishOrder();
});

Then('debería ver el mensaje de confirmación {string}', async function (this: CustomWorld, confirmation: string) {
  await this.checkoutPage.assertCheckout(confirmation);
});
