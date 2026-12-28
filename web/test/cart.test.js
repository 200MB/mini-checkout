import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setQuantity, subtotal } from '../src/cart.js';

const product = { id: 1, priceCents: 250, stock: 3 };

test('caps quantity at stock', () => {
  assert.deepEqual(setQuantity({}, product, 10), { 1: 3 });
});

test('removes an item at zero', () => {
  assert.deepEqual(setQuantity({ 1: 2 }, product, 0), {});
});

test('sums the cart in cents', () => {
  assert.equal(subtotal({ 1: 3 }, [product]), 750);
});
