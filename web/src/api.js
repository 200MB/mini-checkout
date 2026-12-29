async function request(url, options) {
  const res = await fetch(url, options);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error ?? 'Request failed'), { status: res.status });
  return body;
}

// crypto.randomUUID is missing on plain HTTP pages.
export const uuid = () =>
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16),
  );

export const getProducts = () => request('/api/products');

export const placeOrder = (items, key) =>
  request('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({
      items: Object.entries(items).map(([id, quantity]) => ({ productId: Number(id), quantity })),
    }),
  });

export const getOrder = (id) => request(`/api/orders/${id}`);

export const setOrderStatus = (id, status) =>
  request(`/api/orders/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
