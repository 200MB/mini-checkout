import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import { app } from '../src/app.js';
import { pool } from '../src/db.js';
import { migrate } from '../src/migrate.js';

process.env.NODE_ENV = 'test';
let server, base, productId;

before(async () => {
  await migrate();
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

beforeEach(async () => {
  const { rows } = await pool.query(
    'INSERT INTO products (name, price_cents, stock) VALUES ($1, 500, 3) RETURNING id',
    [`test-${randomUUID()}`],
  );
  productId = rows[0].id;
});

after(async () => {
  server.close();
  await pool.end();
});

const send = async (method, path, body, key = randomUUID()) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};
const order = (quantity, key, extra) =>
  send('POST', '/orders', { items: [{ productId, quantity, ...extra }] }, key);
const stock = async () =>
  (await pool.query('SELECT stock FROM products WHERE id = $1', [productId])).rows[0].stock;

test('prices come from the server, not the client', async () => {
  const res = await order(2, undefined, { priceCents: 1 });
  assert.equal(res.status, 201);
  assert.equal(res.body.totalCents, 1000);
});

test('rejects overselling without changing stock', async () => {
  assert.equal((await order(4)).status, 409);
  assert.equal(await stock(), 3);
});

test('concurrent buyers cannot oversell', async () => {
  const results = await Promise.all(Array.from({ length: 10 }, () => order(1)));
  assert.equal(results.filter((r) => r.status === 201).length, 3);
  assert.equal(await stock(), 0);
});

test('retrying with the same key creates one order', async () => {
  const key = randomUUID();
  const [a, b] = await Promise.all([order(3, key), order(3, key)]);
  assert.deepEqual([a.status, b.status].sort(), [200, 201]);
  assert.equal(a.body.id, b.body.id);
});

test('cancelling restocks exactly once', async () => {
  const { body } = await order(2);
  const cancel = () => send('PATCH', `/orders/${body.id}/status`, { status: 'cancelled' });
  assert.equal((await cancel()).status, 200);
  assert.equal((await cancel()).status, 409);
  assert.equal(await stock(), 3);
});

test('validates input', async () => {
  assert.equal((await order(0)).status, 400);
  assert.equal((await order(1.5)).status, 400);
});
