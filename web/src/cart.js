export function setQuantity(items, product, quantity) {
  const next = { ...items };
  const clamped = Math.min(quantity, product.stock, 99);
  if (clamped > 0) next[product.id] = clamped;
  else delete next[product.id];
  return next;
}

export const subtotal = (items, products) =>
  products.reduce((sum, p) => sum + p.priceCents * (items[p.id] ?? 0), 0);

export const money = (cents) => `${(cents / 100).toFixed(2)} SAR`;
