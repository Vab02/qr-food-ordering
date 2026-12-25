import { useCallback, useEffect, useState } from 'react';
import { apiRequest, clearAuth, loadAuth } from '../api.js';
import LoginForm from '../components/LoginForm.jsx';

const ALLOWED_ROLES = ['ROLE_KITCHEN', 'ROLE_ADMIN'];

function KitchenPage({ navigate }) {
  const [auth, setAuth] = useState(() => {
    const saved = loadAuth();
    return saved?.roles?.some((r) => ALLOWED_ROLES.includes(r)) ? saved : null;
  });

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const handleLogout = useCallback(() => {
    clearAuth();
    setAuth(null);
    setOrders([]);
  }, []);

  const loadOrders = useCallback(async () => {
    if (!auth) return;
    try {
      const data = await apiRequest('/api/kitchen/orders', { authHeader: auth.authHeader });
      setOrders(data);
      setError('');
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleLogout();
        return;
      }
      setError(err.message || 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  }, [auth, handleLogout]);

  useEffect(() => {
    if (!auth) return undefined;
    setLoading(true);
    loadOrders();
    const timer = setInterval(loadOrders, 5000);
    return () => clearInterval(timer);
  }, [auth, loadOrders]);

  async function updateStatus(orderId, status) {
    setUpdatingId(orderId);
    setError('');
    try {
      await apiRequest(`/api/kitchen/orders/${orderId}/status`, {
        method: 'PATCH',
        body: { status },
        authHeader: auth.authHeader,
      });
      await loadOrders();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleLogout();
        return;
      }
      setError(err.message || 'Failed to update order status.');
    } finally {
      setUpdatingId(null);
    }
  }

  if (!auth) {
    return (
      <LoginForm
        title="Kitchen Login"
        subtitle="Sign in with your kitchen or admin account."
        allowedRoles={ALLOWED_ROLES}
        onSuccess={(newAuth) => setAuth(newAuth)}
      />
    );
  }

  return (
    <div>
      <header className="topbar">
        <div>
          <h1>Kitchen Orders</h1>
          <span className="muted small">Signed in as {auth.username}</span>
        </div>
        <div className="btn-group">
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadOrders}>
            Refresh
          </button>
          {auth.roles.includes('ROLE_ADMIN') && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/admin')}>
              Admin
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="container">
        {error && <p className="alert alert-error">{error}</p>}

        {loading && orders.length === 0 ? (
          <div className="card">Loading active orders...</div>
        ) : orders.length === 0 ? (
          <div className="card">No active orders right now. Auto-refreshing every 5 seconds.</div>
        ) : (
          <div className="grid-cards">
            {orders.map((order) => (
              <article key={order.id} className="card stack">
                <div className="row-between">
                  <div>
                    <h2 className="table-heading">Table {order.tableNumber}</h2>
                    <span className="muted small">
                      Order #{order.id} · {new Date(order.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <span className={`status-badge status-${order.status.toLowerCase()}`}>
                    {order.status}
                  </span>
                </div>

                <ul className="order-items-list">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      <strong>{item.quantity}×</strong> {item.itemName}
                    </li>
                  ))}
                </ul>

                {order.notes && (
                  <p className="note-box">Note: {order.notes}</p>
                )}

                <div className="btn-group wrap">
                  {order.status === 'PLACED' && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={updatingId === order.id}
                      onClick={() => updateStatus(order.id, 'PREPARING')}
                    >
                      Preparing
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-success"
                    disabled={updatingId === order.id}
                    onClick={() => updateStatus(order.id, 'SERVED')}
                  >
                    Served
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={updatingId === order.id}
                    onClick={() => updateStatus(order.id, 'CANCELLED')}
                  >
                    Cancel
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default KitchenPage;
