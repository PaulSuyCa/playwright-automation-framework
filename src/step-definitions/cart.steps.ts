import { When, Then } from '@cucumber/cucumber';
import type { CustomWorld } from '../support/world';

function parseCount(value: string): number {
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new Error('El contador esperado debe ser un entero no negativo.');
  }
  return Number(value);
}

When('agrega el producto {string} al carrito', async function (this: CustomWorld, productId: string) {
  await this.inventoryPage.addProductToCart(productId);
});

Then('el contador del carrito debería mostrar {string}', async function (this: CustomWorld, count: string) {
  await this.inventoryPage.assertCartCount(parseCount(count));
});

When('ingresa al carrito de compras', async function (this: CustomWorld) {
  await this.inventoryPage.openCart();
  await this.cartPage.assertOpened();
});

Then('debería ver {string} productos en el carrito', async function (this: CustomWorld, count: string) {
  await this.cartPage.assertItemCount(parseCount(count));
});

Then('debería ver el producto {string} en el carrito', async function (this: CustomWorld, productName: string) {
  await this.cartPage.assertProduct(productName);
});
