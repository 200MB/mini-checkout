import express from 'express';
import { pool } from './db.js';
import { HttpError } from './errors.js';
import { createOrder, findOrder, setStatus } from './orders.js';
import { parseItems, requireUuid } from './validate.js';

export const app = express();
app.use(express.json({ limit: '10kb' }));

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return;
    console.log(JSON.stringify({ method: req.method, path: req.path, status: res.statusCode, ms: Date.now() - start }));
  });
  next();
});

app.get('/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});

app.get('/api/products', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, name, price_cents AS "priceCents", stock, image FROM products ORDER BY id',
  );
  res.json(rows);
});

app.post('/api/orders', async (req, res) => {
  const key = requireUuid(req.get('Idempotency-Key'), 'Idempotency-Key');
  const { order, created } = await createOrder(parseItems(req.body?.items), key);
  res.status(created ? 201 : 200).json(order);
});

app.get('/api/orders/:id', async (req, res) => {
  const order = await findOrder(pool, 'id', requireUuid(req.params.id, 'id'));
  if (!order) throw new HttpError(404, 'order not found');
  res.json(order);
});

app.patch('/api/orders/:id/status', async (req, res) => {
  res.json(await setStatus(requireUuid(req.params.id, 'id'), req.body?.status));
});

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'internal error' : err.message, details: err.details });
});
