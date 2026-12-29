import { useEffect, useState } from 'react';
import { getProducts, placeOrder } from './api.js';
import Cart from './Cart.jsx';
import Orders from './Orders.jsx';
import { saveOrderId } from './orderHistory.js';
import { money } from './cart.js';
import { useCart } from './useCart.js';

export default function App() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const cart = useCart();
  const [hash, setHash] = useState(window.location.hash);
  const showOrders = hash === '#orders';

  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const refresh = () =>
    getProducts()
      .then(setProducts)
      .catch(() => setError('Could not load products. Reload the page to try again.'));

  useEffect(() => {
    refresh();
  }, []);

  async function checkout() {
    setBusy(true);
    setError('');
    try {
      const placed = await placeOrder(cart.items, cart.key);
      saveOrderId(placed.id);
      setOrder(placed);
      cart.clear();
    } catch (err) {
      setError(err.status === 409 ? 'Stock changed. Lower the quantity and order again.' : err.message);
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  return (
    <>
      <header>
        <img src="/logo.svg" alt="Store logo" width="162" height="57" />
        <nav>
          <a href="#products" aria-current={showOrders ? undefined : 'page'}>Products</a>
          <a href="#orders" aria-current={showOrders ? 'page' : undefined}>Orders</a>
        </nav>
      </header>
      <div className="title">
        <h1>{showOrders ? 'Your Orders' : 'Tile Collections'}</h1>
      </div>
      {showOrders ? (
        <Orders products={products ?? []} onChange={refresh} />
      ) : (
        <main>
          <section aria-label="Products" className="catalog">
            {!products && !error && <p>Loading products…</p>}
            {products?.map((p) => (
              <article key={p.id}>
                {p.image ? <img src={`/tiles/${p.image}.png`} alt="" /> : <div className="blank" />}
                <h2>{p.name}</h2>
                <p className="price">{money(p.priceCents)}</p>
                <p className="stock">{p.stock ? `${p.stock} in stock` : 'Sold out'}</p>
                <button
                  className="buy"
                  disabled={busy || (cart.items[p.id] ?? 0) >= p.stock}
                  onClick={() => cart.update(p, (cart.items[p.id] ?? 0) + 1)}
                >
                  Add to cart
                </button>
              </article>
            ))}
          </section>
          <aside>
            {error && <p role="alert">{error}</p>}
            {order && (
              <p role="status">
                Order {order.id.slice(0, 8)} placed. Total {money(order.totalCents)}.
              </p>
            )}
            <Cart products={products ?? []} cart={cart} busy={busy} onCheckout={checkout} />
          </aside>
        </main>
      )}
      <footer>Mini Checkout</footer>
    </>
  );
}
