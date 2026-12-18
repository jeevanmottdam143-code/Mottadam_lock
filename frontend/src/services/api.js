import axios from 'axios';
import { supabase } from './supabase.js';

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 30000 });

api.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession();
  if (data.session?.access_token) config.headers.Authorization = `Bearer ${data.session.access_token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    if (err.response?.status === 403 && err.response.data?.code === 'SUSPENDED') {
      await supabase.auth.signOut();
      sessionStorage.setItem('ml_notice', err.response.data.error);
      window.location.assign('/login');
    }
    if (err.response?.status === 401 && err.response.data?.code === 'BAD_SESSION') await supabase.auth.signOut();
    return Promise.reject(err);
  },
);

/** Human readable message from any failed request. */
export function errMsg(e, fallback = 'Something went wrong. Please try again.') {
  if (e?.response?.data?.error) return e.response.data.error;
  if (e?.code === 'ERR_NETWORK' || !e?.response) return navigator.onLine ? 'Cannot reach the server. Check your connection and try again.' : 'You are offline. Reconnect to continue.';
  return e?.message || fallback;
}

export const get = (url, params) => api.get(url, { params }).then((r) => r.data);
export const post = (url, body) => api.post(url, body).then((r) => r.data);
export const patch = (url, body) => api.patch(url, body).then((r) => r.data);
export const del = (url) => api.delete(url).then((r) => r.data);

/** Open a short-lived signed URL (download or inline) */
export async function fetchFileUrl(path, download = false) {
  return get(path, { download: download ? 1 : 0 });
}
export function triggerDownload(url, name) {
  const a = document.createElement('a');
  a.href = url; a.download = name || ''; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
}
