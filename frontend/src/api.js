const AUTH_STORAGE_KEY = 'qr_order_staff_auth';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

export function makeBasicAuthHeader(username, password) {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return `Basic ${btoa(binary)}`;
}

export function loadAuth() {
  try {
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuth(auth) {
  sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
}

export function clearAuth() {
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
}

export function formatMoney(value) {
  const num = Number(value);
  if (Number.isNaN(num)) {
    return '0.00';
  }
  return num.toFixed(2);
}

export async function apiRequest(path, { method = 'GET', body, authHeader } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (authHeader) {
    headers.Authorization = authHeader;
  }

  const response = await fetch(apiUrl(path), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    let message = data?.message || `Request failed (HTTP ${response.status})`;
    if (data?.errors && typeof data.errors === 'object') {
      const details = Object.values(data.errors).join('. ');
      if (details) {
        message = `${message}: ${details}`;
      }
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}

export async function downloadAuthorizedFile(path, filename, authHeader) {
  const response = await fetch(apiUrl(path), {
    headers: { Authorization: authHeader },
  });

  if (!response.ok) {
    const err = new Error(`Download failed (HTTP ${response.status})`);
    err.status = response.status;
    throw err;
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
