import { useState } from 'react';

function HomePage({ navigate }) {
  const [token, setToken] = useState('');

  function handleOpenMenu(e) {
    e.preventDefault();
    if (!token.trim()) {
      return;
    }
    navigate(`/menu?token=${encodeURIComponent(token.trim())}`);
  }

  return (
    <div className="container narrow">
      <div className="card stack">
        <div>
          <h1>QR Food Ordering</h1>
          <p className="muted">Scan a table QR code to order, or open a staff screen below.</p>
        </div>

        <form onSubmit={handleOpenMenu} className="stack">
          <label className="field">
            <span>Customer table QR token (for testing)</span>
            <input
              type="text"
              placeholder="Paste QR token..."
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={!token.trim()}>
            Open Customer Menu
          </button>
        </form>

        <hr className="divider" />

        <div className="btn-group">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/kitchen')}>
            Kitchen Screen
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/admin')}>
            Admin Panel
          </button>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
