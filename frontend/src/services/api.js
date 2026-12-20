// Empty by default, so requests go to the same origin: /api on Vercel, and
// the Vite dev proxy locally. Set VITE_API_URL only to call an API hosted
// on a different domain.
const API_URL = import.meta.env.VITE_API_URL ?? '';

// Wraps fetch with the API base URL, the auth header, and JSON handling.
// A 401 on an authenticated request means the session is no longer valid.
async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('token');

  const headers = { ...options.headers };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (response.status === 401 && token) {
    localStorage.removeItem('token');
    window.location.href = '/login';
    throw new Error('Session expired');
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const message = typeof data.error === 'string' ? data.error : 'Something went wrong';
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export { apiFetch, API_URL };
