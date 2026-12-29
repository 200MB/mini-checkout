import { useEffect, useState } from 'react';
import { getOrder, setOrderStatus } from './api.js';
import { money } from './cart.js';
import { savedOrderIds } from './orderHistory.js';

export default function Orders({ products, onChange }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Without accounts, this browser only asks for the orders it placed.
  const load = () =>
    Promise.allSettled(savedOrderIds().map(getOrder)).then((results) => {
      setOrders(results.filter((r) => r.status === 'fulfilled').map((r) => r.value));
      if (results.some((r) => r.status === 'rejected' && r.reason.status !== 404)) {
        setError('Some orders could not be loaded.');
      }
    });

  useEffect(() => {
    load();
  }, []);

  async function change(id, status) {
    setBusy(true);
    setError('');
    try {
      await setOrderStatus(id, status);
    } catch (err) {
      setError(err.message);
    }
    await Promise.all([load(), onChange()]);
    setBusy(false);
  }

  const name = (id) => products.find((p) => p.id === id)?.name ?? `Product ${id}`;

  return (
    <section aria-label="Orders" className="orders">
      {error && <p role="alert">{error}</p>}
      {!orders && <p>Loading orders…</p>}
      {orders?.length === 0 && <p>No orders yet. Place one from the Products page.</p>}
      {orders?.map((order) => (
        <div key={order.id} className="order">
          <h2>
            Order {order.id.slice(0, 8)} <span className={`badge ${order.status}`}>{order.status}</span>
          </h2>
          <ul>
            {order.items.map((item) => (
              <li key={item.productId}>
                <span>{name(item.productId)}</span>
                <span>× {item.quantity}</span>
                <span>{money(item.unitPriceCents * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <p>Total {money(order.totalCents)}</p>
          {order.status === 'pending' && (
            <>
              <button disabled={busy} onClick={() => change(order.id, 'paid')}>
                Mark as paid
              </button>{' '}
              <button className="link" disabled={busy} onClick={() => change(order.id, 'cancelled')}>
                Cancel order
              </button>
            </>
          )}
        </div>
      ))}
    </section>
  );
}
