import { HttpError } from './errors.js';

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function requireUuid(value, field) {
  if (!UUID.test(value ?? '')) throw new HttpError(400, `${field} must be a UUID`);
  return value;
}

export function parseItems(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw new HttpError(400, 'items must contain 1 to 50 entries');
  }
  const quantities = new Map();
  for (const item of items) {
    const { productId, quantity } = item ?? {};
    if (!Number.isInteger(productId) || productId < 1 || productId > 2147483647) {
      throw new HttpError(400, 'invalid productId');
    }
    const total = (quantities.get(productId) ?? 0) + quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || total > 99) {
      throw new HttpError(400, 'quantity must be an integer from 1 to 99');
    }
    quantities.set(productId, total);
  }
  return quantities;
}
