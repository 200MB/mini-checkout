import { useEffect, useState } from 'react';
import { uuid } from './api.js';
import { setQuantity } from './cart.js';

const empty = () => ({ items: {}, key: uuid() });

function load() {
  try {
    return JSON.parse(localStorage.getItem('cart')) ?? empty();
  } catch {
    return empty();
  }
}

export function useCart() {
  const [cart, setCart] = useState(load);

  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart]);

  return {
    ...cart,
    // A changed cart is a new order, so it gets a new idempotency key.
    update: (product, quantity) =>
      setCart((c) => ({ items: setQuantity(c.items, product, quantity), key: uuid() })),
    clear: () => setCart(empty()),
  };
}
