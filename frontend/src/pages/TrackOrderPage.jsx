import { useCallback, useEffect, useState } from 'react';
import { apiRequest, formatMoney } from '../api.js';

const STEPS = ['PLACED', 'PREPARING', 'SERVED'];

function TrackOrderPage({ trackingToken, navigate }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrder = useCallback(async () => {
    try {
      const data = await apiRequest(`/api/orders/track/${encodeURIComponent(trackingToken)}`);
      setOrder(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load order.');
    } finally {
      setLoading(false);
    }
  }, [trackingToken]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    if (!order || order.status === 'SERVED' || order.status === 'CANCELLED') {
      return undefined;
    }
    const timer = setInterval(fetchOrder, 5000);
    return () => clearInterval(timer);
  }, [order, fetchOrder]);

  const lastQrToken = sessionStorage.getItem('last_qr_token');

  if (loading) {
    return (
      <div className="container narrow">
        <div className="card">Loading order status...</div>
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="container narrow">
        <div className="card stack">
          <h1>Order Not Found</h1>
          <p className="alert alert-error">{error}</p>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const currentStepIndex = STEPS.indexOf(order.status);

  return (
    <div className="container narrow">
      <div className="card stack">
        <div className="row-between">
          <div>
            <h1>Order #{order.id}</h1>
            <p className="muted">Table {order.tableNumber}</p>
          </div>
          <span className={`status-badge status-${order.status.toLowerCase()}`}>
            {order.status}
          </span>
        </div>

        {order.status === 'CANCELLED' ? (
          <p className="alert alert-error">This order was cancelled by the kitchen.</p>
        ) : (
          <div className="progress-steps">
            {STEPS.map((step, index) => (
              <div
                key={step}
                className={`progress-step ${index <= currentStepIndex ? 'active' : ''}`}
              >
                <span className="progress-dot" />
                <span className="small">{step}</span>
              </div>
            ))}
          </div>
        )}

        <hr className="divider" />

        <div className="stack-sm">
          <h3>Receipt</h3>
          {order.items.map((item) => (
            <div key={item.id} className="row-between">
              <span>
                {item.quantity} × {item.itemName}{' '}
                <span className="muted small">(${formatMoney(item.unitPrice)})</span>
              </span>
              <strong>${formatMoney(item.lineTotal)}</strong>
            </div>
          ))}
          {order.notes && (
            <p className="muted small">Notes: {order.notes}</p>
          )}
          <div className="row-between total-line">
            <span>Total</span>
            <strong>${formatMoney(order.totalAmount)}</strong>
          </div>
        </div>

        <p className="muted small">
          {order.status === 'PLACED' || order.status === 'PREPARING'
            ? 'Refreshing automatically every 5 seconds.'
            : 'Order finished.'}
        </p>

        <div className="btn-group">
          <button type="button" className="btn btn-secondary" onClick={fetchOrder}>
            Refresh
          </button>
          {lastQrToken && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate(`/menu?token=${encodeURIComponent(lastQrToken)}`)}
            >
              Order More
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default TrackOrderPage;
