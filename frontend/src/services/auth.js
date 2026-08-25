import { apiFetch } from './api';

function register(data) {
  return apiFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

function login(data) {
  return apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

function getMe() {
  return apiFetch('/api/auth/me');
}

export { register, login, getMe };
