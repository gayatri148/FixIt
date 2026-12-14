import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';
const MEDIA_BASE = import.meta.env.VITE_MEDIA_URL || '';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Persistent anonymous voter session token for duplicate vote prevention
function getVoterToken() {
  let token = localStorage.getItem('fixit_voter_token');
  if (!token) {
    token = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem('fixit_voter_token', token);
  }
  return token;
}

api.interceptors.request.use((config) => {
  const adminToken = localStorage.getItem('fixit_admin_token');
  if (adminToken && config.url?.startsWith('/admin')) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  } else if (adminToken && config.url?.startsWith('/auth/me')) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  } else if (adminToken && config.url?.startsWith('/categories')) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  }
  config.headers['x-voter-token'] = getVoterToken();
  return config;
});

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${MEDIA_BASE}${url}`;
}
