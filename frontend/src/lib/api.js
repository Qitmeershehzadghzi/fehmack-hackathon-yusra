import axios from 'axios';

export const TOKEN_KEY = 'sahulat_token';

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

export const API_ORIGIN = /^https?:\/\//i.test(API_BASE_URL)
  ? API_BASE_URL.replace(/\/api$/i, '')
  : '';

export const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || '').trim() || API_ORIGIN || undefined;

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
  async (error) => {
    const status = error.response?.status;
    const payload = error.response?.data;
    const token = localStorage.getItem(TOKEN_KEY);
    const config = error.config;
    const isCurrentSession = () =>
      (config?.headers?.Authorization || '') ===
      (localStorage.getItem(TOKEN_KEY) ? `Bearer ${localStorage.getItem(TOKEN_KEY)}` : '');

    // Retry one transient read failure. Mutations always need an explicit retry.
    const transient = error.code === 'ERR_NETWORK' || [502, 503, 504].includes(status);
    if (config?.method === 'get' && transient && !config.sahulatRetried &&
        !config.signal?.aborted && isCurrentSession()) {
      config.sahulatRetried = true;
      await new Promise((resolve) => setTimeout(resolve, 750));
      if (!config.signal?.aborted && isCurrentSession()) return api.request(config);
    }

    // Expired or revoked JWT: clear the session so protected routes redirect to login.
    if (status === 401 && token && isCurrentSession()) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('sahulat:logout'));
    }

    const isBlob = payload instanceof Blob;

    const err = new Error(
      (!isBlob && payload?.message) ||
        (error.code === 'ERR_NETWORK'
          ? 'Cannot reach the server. Check that the API is running.'
          : error.code === 'ECONNABORTED'
          ? 'The request timed out. Please try again.'
          : error.message || 'Something went wrong')
    );
    err.status = status;
    err.details = isBlob ? null : payload?.details;
    throw err;
  }
);

export default api;
