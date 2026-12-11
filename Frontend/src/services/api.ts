import axios from 'axios';

const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:3333').replace(
  /\/+$/,
  '',
);

export const api = axios.create({
  baseURL: `${apiOrigin}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('@SalaBrecht:token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});