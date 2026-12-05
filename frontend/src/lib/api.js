import axios from 'axios';

export const TOKEN_KEY = 'nexus_token';

// VITE_API_URL may be the API origin (https://api.example.com) or the full
// base (https://api.example.com/api). Normalise both into a single baseURL.
const normalizeBaseUrl = (value) => {
  const raw = (value || '').trim();
  if (!raw) return '/api';

  if (/^https?:\/\//i.test(raw)) {
    const url = raw.replace(/\/+$/, '');
    return /\/api$/i.test(url) ? url : `${url}/api`;
  }

  return raw.replace(/\/+$/, '') || '/api';
};

export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_URL);

// Origin that serves uploaded files, e.g. https://my-api.vercel.app
export const API_ORIGIN = /^https?:\/\//i.test(API_BASE_URL)
  ? API_BASE_URL.replace(/\/api$/i, '')
  : '';

// Uploads come back as "/uploads/<file>"; on a separately deployed frontend
// that relative path would resolve to the frontend host, so prefix the API.
export const resolveAssetUrl = (url) => {
  if (!url) return '';
  if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) return url;
  if (!API_ORIGIN) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const payload = error.response?.data;

    if (status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('nexus:logout'));
    }

    const message =
      payload?.message ||
      (error.code === 'ERR_NETWORK'
        ? 'Cannot reach the server. Is the backend running?'
        : error.message || 'Something went wrong');

    const err = new Error(message);
    err.status = status;
    err.details = payload?.details;
    return Promise.reject(err);
  }
);

export default api;
