// ─────────────────────────────────────────────────────────────────────────────
// API client for the website and the admin panel (backend.md §10.1).
// Always calls /api/v1 on THIS domain; Next.js forwards it to Express
// (next.config.mjs). Auth uses httpOnly cookies, sent automatically.
//
//   const data = await api('/products');
//   await api('/admin/products', { method: 'POST', body: input });
//
// Errors are thrown as ApiError with the server's message, code and field —
// the same shape the forms already use (err.message / err.code / err.field).
// ─────────────────────────────────────────────────────────────────────────────

const BASE = '/api/v1';

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || (status === 0 ? 'Can’t reach the server. Check your connection and try again.' : 'Something went wrong. Please try again.'));
    this.name = 'ApiError';
    this.status = status;
    this.code = body?.code ?? (status === 0 ? 'NETWORK' : undefined);
    this.field = body?.field;
    this.details = body?.details;
  }
}

async function send(path, { method = 'GET', body, signal } = {}) {
  try {
    return await fetch(BASE + path, {
      method,
      signal,
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(body !== undefined && { 'Content-Type': 'application/json' }) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError(0, null); // offline / server down
  }
}

// An expired access token gets ONE refresh (shared by parallel requests), then a retry.
// Admin and customer sessions refresh separately.
const refreshing = new Map();
function refresh(kind) {
  if (!refreshing.has(kind)) {
    const path = kind === 'admin' ? '/admin/auth/refresh' : '/auth/refresh';
    refreshing.set(kind, send(path, { method: 'POST' }).then((r) => r.ok).catch(() => false).finally(() => refreshing.delete(kind)));
  }
  return refreshing.get(kind);
}

export async function api(path, opts = {}) {
  let res = await send(path, opts);

  const isAuthCall = /\/auth\/(refresh|login|logout)/.test(path);
  if (res.status === 401 && !isAuthCall) {
    const body = await res.clone().json().catch(() => null);
    if (body?.code === 'TOKEN_EXPIRED' && (await refresh(path.startsWith('/admin') ? 'admin' : 'customer'))) {
      res = await send(path, opts);
    }
  }

  const json = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json);
  return json && 'data' in json ? json.data : json;
}

// For SWR: useSWR('/products', fetcher)
export const fetcher = (path) => api(path);
