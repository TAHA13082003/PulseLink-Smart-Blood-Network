import axios from 'axios';

export const API = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const api = axios.create({ baseURL: API });

let refreshPromise = null;

api.interceptors.request.use(config => {
  const token = localStorage.getItem('access');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  response => response,
  async error => {
    const config = error.config;
    const url = String(config?.url || '');
    if (
      error.response?.status !== 401 ||
      !config ||
      config._retry ||
      ['/auth/token/', '/auth/register/', '/auth/refresh/'].some(path => url.includes(path))
    ) {
      return Promise.reject(error);
    }

    const refresh = localStorage.getItem('refresh');
    if (!refresh) {
      localStorage.removeItem('access');
      window.dispatchEvent(new Event('pulselink:auth-expired'));
      return Promise.reject(error);
    }

    config._retry = true;
    try {
      if (!refreshPromise) {
        refreshPromise = axios
          .post(`${API}/auth/refresh/`, { refresh })
          .then(response => {
            const next = response.data?.access;
            if (!next) throw new Error('Refresh response did not include an access token.');
            localStorage.setItem('access', next);
            if (response.data?.refresh) localStorage.setItem('refresh', response.data.refresh);
            return next;
          })
          .catch(refreshError => {
            localStorage.removeItem('access');
            localStorage.removeItem('refresh');
            window.dispatchEvent(new Event('pulselink:auth-expired'));
            throw refreshError;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }
      const nextToken = await refreshPromise;
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${nextToken}`;
      return api(config);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  }
);