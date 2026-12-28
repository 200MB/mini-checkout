import { transaction } from './db.js';
import { HttpError } from './errors.js';

export async function findOrder(db, column, value) {
  const { rows } = await db.query(
    `SELECT o.id, o.status, o.total_cents AS "totalCents",
            json_agg(json_build_object('productId', i.product_id, 'quantity', i.quantity,
              'unitPriceCents', i.unit_price_cents) ORDER BY i.product_id) AS items
       FROM orders o JOIN order_items i ON i.order_id = o.id
      WHERE o.${column === 'id' ? 'id' : 'idempotency_key'} = $1
      GROUP BY o.id`,
    [value],
  );
  return rows[0];
}

export function createOrder(quantities, key) {
  return transaction(async (db) => {
    const ids = [...quantities.keys()];
    // Locking in id order prevents deadlocks between overlapping carts.
    const { rows: products } = await db.query(
      'SELECT id, price_cents, stock FROM products WHERE id = ANY($1) ORDER BY id FOR UPDATE',
      [ids],
    );

    // Checked after the lock so that a concurrent retry sees the first attempt's order.
    const existing = await findOrder(db, 'key', key);
    if (existing) return { order: existing, created: false };

    if (products.length !== ids.length) throw new HttpError(404, 'unknown product');

    const short = products
      .filter((p) => p.stock < quantities.get(p.id))
      .map((p) => ({ productId: p.id, available: p.stock }));
    if (short.length) throw new HttpError(409, 'insufficient stock', short);

    const total = products.reduce((sum, p) => sum + p.price_cents * quantities.get(p.id), 0);
    const { rows: [{ id }] } = await db.query(
      'INSERT INTO orders (idempotency_key, total_cents) VALUES ($1, $2) RETURNING id',
      [key, total],
    );

    for (const p of products) {
      const quantity = quantities.get(p.id);
      await db.query('INSERT INTO order_items VALUES ($1, $2, $3, $4)', [id, p.id, quantity, p.price_cents]);
      await db.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [quantity, p.id]);
    }

    return { order: await findOrder(db, 'id', id), created: true };
  });
}

const TRANSITIONS = { pending: ['paid', 'cancelled'], paid: [], cancelled: [] };

export function setStatus(id, status) {
  return transaction(async (db) => {
    const { rows: [order] } = await db.query('SELECT status FROM orders WHERE id = $1 FOR UPDATE', [id]);
    if (!order) throw new HttpError(404, 'order not found');
    if (!TRANSITIONS[order.status].includes(status)) {
      throw new HttpError(409, `cannot change ${order.status} to ${status}`);
    }

    if (status === 'cancelled') {
      await db.query(
        'SELECT 1 FROM products WHERE id IN (SELECT product_id FROM order_items WHERE order_id = $1) ORDER BY id FOR UPDATE',
        [id],
      );
      await db.query(
        `UPDATE products p SET stock = p.stock + i.quantity
           FROM order_items i WHERE i.order_id = $1 AND i.product_id = p.id`,
        [id],
      );
    }
    await db.query('UPDATE orders SET status = $1 WHERE id = $2', [status, id]);
    return findOrder(db, 'id', id);
  });
}
