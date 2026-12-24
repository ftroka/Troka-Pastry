// Small fetch wrapper. All calls go to /api (proxied to the backend in dev, by nginx in production).

export function getToken() {
  try { return localStorage.getItem('troka_token'); } catch { return null; }
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Nuk lidhet me serverin. Provoni përsëri.');
  }

  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const err = new Error(data?.error || `Gabim (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const lek = (n) => `${Number(n).toLocaleString('sq-AL', { maximumFractionDigits: 0 })} Lekë`;
