import { useCallback, useEffect, useState } from 'react';
import { apiRequest, clearAuth, downloadAuthorizedFile, formatMoney, loadAuth } from '../api.js';
import LoginForm from '../components/LoginForm.jsx';

const ALLOWED_ROLES = ['ROLE_ADMIN'];
const EMPTY_ITEM_FORM = {
  name: '',
  category: '',
  price: '',
  description: '',
  imageUrl: '',
  available: true,
};

function AdminPage({ navigate }) {
  const [auth, setAuth] = useState(() => {
    const saved = loadAuth();
    return saved?.roles?.some((r) => ALLOWED_ROLES.includes(r)) ? saved : null;
  });

  const [tab, setTab] = useState('menu');
  const [menuItems, setMenuItems] = useState([]);
  const [tables, setTables] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM_FORM);
  const [tableNumber, setTableNumber] = useState('');

  const handleLogout = useCallback(() => {
    clearAuth();
    setAuth(null);
  }, []);

  const loadData = useCallback(async () => {
    if (!auth) return;
    try {
      const [itemsData, tablesData] = await Promise.all([
        apiRequest('/api/admin/menu', { authHeader: auth.authHeader }),
        apiRequest('/api/admin/tables', { authHeader: auth.authHeader }),
      ]);
      setMenuItems(itemsData);
      setTables(tablesData);
      setError('');
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleLogout();
        return;
      }
      setError(err.message || 'Could not load admin data.');
    }
  }, [auth, handleLogout]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function startEdit(item) {
    setEditingId(item.id);
    setItemForm({
      name: item.name,
      category: item.category,
      price: String(item.price),
      description: item.description || '',
      imageUrl: item.imageUrl || '',
      available: item.available,
    });
    setNotice('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setEditingId(null);
    setItemForm(EMPTY_ITEM_FORM);
  }

  async function saveMenuItem(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    const payload = {
      name: itemForm.name,
      category: itemForm.category,
      price: Number(itemForm.price),
      description: itemForm.description,
      imageUrl: itemForm.imageUrl,
      available: itemForm.available,
    };

    try {
      if (editingId) {
        await apiRequest(`/api/admin/menu/${editingId}`, {
          method: 'PUT',
          body: payload,
          authHeader: auth.authHeader,
        });
        setNotice('Menu item updated.');
      } else {
        await apiRequest('/api/admin/menu', {
          method: 'POST',
          body: payload,
          authHeader: auth.authHeader,
        });
        setNotice('Menu item added.');
      }
      resetForm();
      await loadData();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleLogout();
        return;
      }
      setError(err.message || 'Failed to save menu item.');
    }
  }

  async function toggleAvailability(item) {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/admin/menu/${item.id}/availability`, {
        method: 'PATCH',
        body: { available: !item.available },
        authHeader: auth.authHeader,
      });
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update availability.');
    }
  }

  async function deleteMenuItem(item) {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/admin/menu/${item.id}`, {
        method: 'DELETE',
        authHeader: auth.authHeader,
      });
      if (editingId === item.id) {
        resetForm();
      }
      setNotice('Menu item deleted.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete menu item.');
    }
  }

  async function addTable(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/admin/tables', {
        method: 'POST',
        body: { tableNumber: Number(tableNumber) },
        authHeader: auth.authHeader,
      });
      setTableNumber('');
      setNotice('Table added with a new random QR token.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to add table.');
    }
  }

  async function downloadQr(table) {
    setError('');
    try {
      await downloadAuthorizedFile(
        table.qrDownloadUrl,
        `table-${table.tableNumber}-qr.png`,
        auth.authHeader
      );
    } catch (err) {
      setError(err.message || 'Could not download QR code.');
    }
  }

  if (!auth) {
    return (
      <LoginForm
        title="Admin Login"
        subtitle="Sign in with your admin account."
        allowedRoles={ALLOWED_ROLES}
        onSuccess={(newAuth) => setAuth(newAuth)}
      />
    );
  }

  return (
    <div>
      <header className="topbar">
        <div>
          <h1>Admin Panel</h1>
          <span className="muted small">Signed in as {auth.username}</span>
        </div>
        <div className="btn-group">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/kitchen')}>
            Kitchen
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="container stack">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'menu' ? 'active' : ''}`}
            onClick={() => setTab('menu')}
          >
            Menu ({menuItems.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'tables' ? 'active' : ''}`}
            onClick={() => setTab('tables')}
          >
            Tables &amp; QR ({tables.length})
          </button>
        </div>

        {error && <p className="alert alert-error">{error}</p>}
        {notice && <p className="alert alert-ok">{notice}</p>}

        {tab === 'menu' ? (
          <>
            <form onSubmit={saveMenuItem} className="card stack">
              <h2>{editingId ? 'Edit Food Item' : 'Add Food Item'}</h2>

              <div className="form-grid">
                <label className="field">
                  <span>Name *</span>
                  <input
                    type="text"
                    maxLength={120}
                    required
                    value={itemForm.name}
                    onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  />
                </label>

                <label className="field">
                  <span>Category *</span>
                  <input
                    type="text"
                    maxLength={60}
                    placeholder="e.g., Starters, Mains, Drinks"
                    required
                    value={itemForm.category}
                    onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                  />
                </label>

                <label className="field">
                  <span>Price ($) *</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={itemForm.price}
                    onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                  />
                </label>

                <label className="field">
                  <span>Image URL (optional)</span>
                  <input
                    type="url"
                    maxLength={500}
                    placeholder="https://..."
                    value={itemForm.imageUrl}
                    onChange={(e) => setItemForm({ ...itemForm, imageUrl: e.target.value })}
                  />
                </label>
              </div>

              <label className="field">
                <span>Description (optional)</span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={itemForm.description}
                  onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                />
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={itemForm.available}
                  onChange={(e) => setItemForm({ ...itemForm, available: e.target.checked })}
                />
                <span>Available to order</span>
              </label>

              <div className="btn-group">
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Save Changes' : 'Add Item'}
                </button>
                {editingId && (
                  <button type="button" className="btn btn-secondary" onClick={resetForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            <div className="stack-sm">
              {menuItems.length === 0 ? (
                <div className="card">No food items yet. Add one above.</div>
              ) : (
                menuItems.map((item) => (
                  <article key={item.id} className="card admin-row">
                    <div>
                      <div className="row-inline">
                        <h3>{item.name}</h3>
                        <span className={`pill ${item.available ? 'pill-ok' : 'pill-muted'}`}>
                          {item.available ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                      <p className="muted small">
                        {item.category} · ${formatMoney(item.price)}
                      </p>
                      {item.description && <p className="small">{item.description}</p>}
                    </div>
                    <div className="btn-group wrap">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(item)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => toggleAvailability(item)}
                      >
                        {item.available ? 'Mark Unavailable' : 'Mark Available'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => deleteMenuItem(item)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </>
        ) : (
          <>
            <form onSubmit={addTable} className="card row-wrap">
              <label className="field grow">
                <span>Table Number</span>
                <input
                  type="number"
                  min="1"
                  max="999"
                  required
                  placeholder="e.g., 1"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary">
                Add Table
              </button>
            </form>

            <div className="stack-sm">
              {tables.length === 0 ? (
                <div className="card">No tables added yet.</div>
              ) : (
                tables.map((table) => (
                  <article key={table.id} className="card admin-row">
                    <div className="break-word">
                      <h3>Table {table.tableNumber}</h3>
                      <p className="muted small">
                        QR Link:{' '}
                        <a href={table.qrUrl} target="_blank" rel="noreferrer">
                          {table.qrUrl}
                        </a>
                      </p>
                    </div>
                    <div className="btn-group wrap">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate(`/menu?token=${encodeURIComponent(table.qrToken)}`)}
                      >
                        Open Menu
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => downloadQr(table)}
                      >
                        Download QR PNG
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default AdminPage;
