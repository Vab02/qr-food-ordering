import { useEffect, useState } from 'react';

function App() {
  const [status, setStatus] = useState('Checking backend...');
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        setStatus(`Backend is ${data.status} (${data.service})`);
      })
      .catch((err) => {
        setError(`Could not reach backend: ${err.message}`);
      });
  }, []);

  return (
    <main className="page">
      <div className="card">
        <h1>QR Food Ordering</h1>
        <p className="subtitle">Step 1: Project setup check</p>
        {error ? (
          <p className="badge badge-error">{error}</p>
        ) : (
          <p className="badge badge-ok">{status}</p>
        )}
      </div>
    </main>
  );
}

export default App;
