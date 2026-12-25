import { useEffect, useMemo, useState } from 'react';
import { apiRequest, formatMoney } from '../api.js';

function MenuPage({ navigate }) {
  const qrToken = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('token') || '').trim();
  }, []);

  const [tableNumber, setTableNumber] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cart, setCart] = useState({});
  const [notes, setNotes] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');

  useEffect(() => {
    if (!qrToken) {
      setError('Missing table QR token. Please scan the QR code on your table.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    Promise.all([
      apiRequest(`/api/tables/resolve?token=${encodeURIComponent(qrToken)}`),
      apiRequest('/api/menu'),
    ])
      .then(([tableData, menuData]) => {
        if (cancelled) return;
        setTableNumber(tableData.tableNumber);
        setMenuItems(menuData);
        sessionStorage.setItem('last_qr_token', qrToken);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Could not load the menu.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [qrToken]);

  const groupedMenu = useMemo(() => {
    const groups = new Map();
    menuItems.forEach((item) => {
      if (!groups.has(item.category)) {
        groups.set(item.category, []);
      }
      groups.get(item.category).push(item);
    });
    return Array.from(groups.entries());
  }, [menuItems]);

  const cartEntries = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = menuItems.find((m) => m.id === Number(id));
        return item ? { item, quantity: qty } : null;
      })
      .filter(Boolean);
  }, [cart, menuItems]);

  const totalCount = cartEntries.reduce((sum, entry) => sum + entry.quantity, 0);
  const estimatedSubtotal = cartEntries.reduce(
    (sum, entry) => sum + Number(entry.item.price) * entry.quantity,
    0
  );

  function changeQty(itemId, delta) {
    setCart((prev) => {
      const nextQty = (prev[itemId] || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: Math.min(nextQty, 50) };
    });
  }

  async function placeOrder() {
    if (cartEntries.length === 0) return;
    setSubmitting(true);
    setOrderError('');

    try {
      const payload = {
        qrToken,
        notes: notes.trim() || null,
        items: cartEntries.map(({ item, quantity }) => ({
          foodItemId: item.id,
          quantity,
        })),
      };
      const order = await apiRequest('/api/orders', { method: 'POST', body: payload });
      setCart({});
      setNotes('');
      setCartOpen(false);
      navigate(`/track/${encodeURIComponent(order.trackingToken)}`);
    } catch (err) {
      setOrderError(err.message || 'Could not place order.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="container narrow">
        <div className="card">Loading menu...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container narrow">
        <div className="card stack">
          <h1>Table Not Found</h1>
          <p className="alert alert-error">{error}</p>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-with-bar">
      <header className="topbar">
        <div>
          <h1>Menu</h1>
          <span className="pill">Table {tableNumber}</span>
        </div>
        {totalCount > 0 && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setCartOpen(true)}>
            Cart ({totalCount})
          </button>
        )}
      </header>

      <main className="container">
        {groupedMenu.length === 0 ? (
          <div className="card">No menu items are currently available.</div>
        ) : (
          groupedMenu.map(([category, items]) => (
            <section key={category} className="menu-section">
              <h2 className="section-title">{category}</h2>
              <div className="item-list">
                {items.map((item) => {
                  const qty = cart[item.id] || 0;
                  return (
                    <article key={item.id} className="card menu-card">
                      {item.imageUrl && (
                        <img src={item.imageUrl} alt={item.name} className="menu-img" />
                      )}
                      <div className="menu-card-body">
                        <div className="row-between">
                          <h3>{item.name}</h3>
                          <strong className="price">${formatMoney(item.price)}</strong>
                        </div>
                        {item.description && <p className="muted small">{item.description}</p>}
                        <div className="menu-card-actions">
                          {qty === 0 ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => changeQty(item.id, 1)}
                            >
                              Add
                            </button>
                          ) : (
                            <div className="qty-control">
                              <button
                                type="button"
                                className="btn btn-secondary btn-icon"
                                onClick={() => changeQty(item.id, -1)}
                                aria-label={`Remove one ${item.name}`}
                              >
                                −
                              </button>
                              <span className="qty-value">{qty}</span>
                              <button
                                type="button"
                                className="btn btn-primary btn-icon"
                                onClick={() => changeQty(item.id, 1)}
                                aria-label={`Add one ${item.name}`}
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </main>

      {totalCount > 0 && !cartOpen && (
        <div className="sticky-bar">
          <button type="button" className="btn btn-primary full-width" onClick={() => setCartOpen(true)}>
            View Cart ({totalCount}) · ${formatMoney(estimatedSubtotal)}
          </button>
        </div>
      )}

      {cartOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-sheet stack">
            <div className="row-between">
              <h2>Your Order (Table {tableNumber})</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCartOpen(false)}>
                Close
              </button>
            </div>

            {cartEntries.length === 0 ? (
              <p className="muted">Your cart is empty.</p>
            ) : (
              <>
                <div className="stack-sm">
                  {cartEntries.map(({ item, quantity }) => (
                    <div key={item.id} className="cart-row">
                      <div>
                        <strong>{item.name}</strong>
                        <p className="muted small">
                          ${formatMoney(item.price)} × {quantity} = ${formatMoney(Number(item.price) * quantity)}
                        </p>
                      </div>
                      <div className="qty-control">
                        <button
                          type="button"
                          className="btn btn-secondary btn-icon"
                          onClick={() => changeQty(item.id, -1)}
                        >
                          −
                        </button>
                        <span className="qty-value">{quantity}</span>
                        <button
                          type="button"
                          className="btn btn-primary btn-icon"
                          onClick={() => changeQty(item.id, 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <label className="field">
                  <span>Notes for kitchen (optional)</span>
                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="e.g., No onions, less spicy"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </label>

                <div className="row-between total-line">
                  <span>Estimated Total</span>
                  <strong>${formatMoney(estimatedSubtotal)}</strong>
                </div>
                <p className="muted small">Final prices and total are confirmed by the server.</p>

                {orderError && <p className="alert alert-error">{orderError}</p>}

                <button
                  type="button"
                  className="btn btn-primary full-width"
                  onClick={placeOrder}
                  disabled={submitting}
                >
                  {submitting ? 'Placing order...' : 'Place Order'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default MenuPage;
