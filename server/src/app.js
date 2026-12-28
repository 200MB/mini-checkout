import express from 'express';
import { pool } from './db.js';
import { HttpError } from './errors.js';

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
    'SELECT id, name, price_cents AS "priceCents", stock FROM products ORDER BY id',
  );
  res.json(rows);
});


app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'internal error' : err.message, details: err.details });
});
