import { money, subtotal } from './cart.js';

export default function Cart({ products, cart, busy, onCheckout }) {
  const lines = products.filter((p) => cart.items[p.id]);
  const total = subtotal(cart.items, products);

  return (
    <>
      <h2>Your cart</h2>
      {!lines.length && <p>Add a product to start an order.</p>}
      <ul>
        {lines.map((p) => (
          <li key={p.id}>
            <span>{p.name}</span>
            <input
              type="number"
              min="1"
              max={p.stock}
              aria-label={`Quantity of ${p.name}`}
              value={cart.items[p.id]}
              disabled={busy}
              onChange={(e) => cart.update(p, Math.max(1, Math.floor(Number(e.target.value))))}
            />
            <button className="link" disabled={busy} onClick={() => cart.update(p, 0)}>
              Remove
            </button>
          </li>
        ))}
      </ul>
      <dl>
        <dt>Subtotal</dt>
        <dd>{money(total)}</dd>
        <dt>Total</dt>
        <dd>{money(total)}</dd>
      </dl>
      <button disabled={busy || !lines.length} onClick={onCheckout}>
        {busy ? 'Placing order…' : 'Place order'}
      </button>
    </>
  );
}
