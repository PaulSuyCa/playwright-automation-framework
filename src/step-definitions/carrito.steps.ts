import { When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import type { CustomWorld } from '../support/world';

// Agregar producto al carrito
When('agrega el producto {string} al carrito', async function (this: CustomWorld, productId: string) {
  await this.inventoryPage.addProductToCart(productId);
  await this.inventoryPage.openCart();
});

Then('el contador del carrito debería mostrar {string}', async function (this: CustomWorld, count: string) {
  const cartCount = await this.inventoryPage.getCartCount();
  expect(cartCount.toString()).to.equal(count);
  await this.cartPage.assertCountProduct(count);
});

// Ver productos en el carrito
When('ingresa al carrito de compras', async function (this: CustomWorld) {
  await this.inventoryPage.openCart();
});

Then('debería ver el producto {string} en el carrito', async function (this: CustomWorld, productName: string) {
  const productNames = await this.cartPage.getProductNames();
  await this.cartPage.assertProduct(productNames, productName);
});
