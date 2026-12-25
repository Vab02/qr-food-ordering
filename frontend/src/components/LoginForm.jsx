import { useState } from 'react';
import { apiRequest, makeBasicAuthHeader, saveAuth } from '../api.js';

function LoginForm({ title, subtitle, allowedRoles, onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const authHeader = makeBasicAuthHeader(username.trim(), password);
      const user = await apiRequest('/api/auth/me', { authHeader });
      const hasRole = user.roles?.some((role) => allowedRoles.includes(role));

      if (!hasRole) {
        setError('This account does not have permission for this page.');
        return;
      }

      const auth = {
        username: user.username,
        roles: user.roles,
        authHeader,
      };
      saveAuth(auth);
      onSuccess(auth);
    } catch (err) {
      if (err.status === 401) {
        setError('Invalid username or password.');
      } else {
        setError(err.message || 'Login failed.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container narrow">
      <div className="card">
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>

        <form onSubmit={handleSubmit} className="stack">
          <label className="field">
            <span>Username</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          {error && <p className="alert alert-error">{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default LoginForm;
