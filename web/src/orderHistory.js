export function savedOrderIds() {
  try {
    return JSON.parse(localStorage.getItem('orders')) ?? [];
  } catch {
    return [];
  }
}

export const saveOrderId = (id) =>
  localStorage.setItem('orders', JSON.stringify([id, ...savedOrderIds().filter((x) => x !== id)].slice(0, 20)));
