import axios from 'axios';

const RAW_API = (import.meta.env.VITE_API_URL || 'https://rentsphere-api-cw65.onrender.com/api')
  .trim()
  .replace(/\/+$/, '');

const API_BASE_URL = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`;

const RAW_ASSET = (import.meta.env.VITE_ASSET_URL || API_BASE_URL.replace(/\/api$/, ''))
  .trim()
  .replace(/\/+$/, '');

export const ASSET_BASE_URL = RAW_ASSET.replace(/\/api$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rentsphere_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
