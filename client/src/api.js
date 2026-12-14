// Single place for all backend calls. Set VITE_API_URL in production (e.g. https://api.yoursite.com/api)
const BASE = import.meta.env.VITE_API_URL || '/api';
export const getToken = () => localStorage.getItem('elora_token');
export const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');

export async function api(path, { method = 'GET', body, auth } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth && { Authorization: 'Bearer ' + getToken() }) },
    body: body && JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong. Please try again.');
  return data;
}
