const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

export function getToken() {
  return localStorage.getItem('token');
}

export function getRole() {
  return localStorage.getItem('role');
}

export function getUsername() {
  return localStorage.getItem('username');
}

export function setAuth({ token, role, username }) {
  localStorage.setItem('token', token);
  localStorage.setItem('role', role || 'CLIENT');
  localStorage.setItem('username', username || '');
}

export function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('role');
  localStorage.removeItem('username');
}

export async function apiFetch(path, { method = 'GET', body, headers = {} } = {}) {
  const token = getToken();

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const finalHeaders = {
    ...headers,
    ...(token ? { Authorization: `Token ${token}` } : {}),
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: finalHeaders,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const msg = (data && (data.detail || data.error || JSON.stringify(data))) || `HTTP ${res.status}`;
    throw new Error(msg);
  }

  return data;
}
