// Server-only reads from the API (page titles, prebuilt product pages).
// Uses API_ORIGIN directly (same as the /api rewrite) and caches for a few minutes.
// Never throws: when the API is down the pages fall back to generic titles.
import 'server-only';
import { cacheLife } from 'next/cache';

const ORIGIN = (process.env.API_ORIGIN || 'http://localhost:5000').replace(/\/$/, '');

async function get(path) {
  try {
    const res = await fetch(`${ORIGIN}/api/v1${path}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    return (await res.json())?.data ?? null;
  } catch {
    return null;
  }
}

export async function getPublishedProducts() {
  'use cache';
  cacheLife('minutes');
  return (await get('/products')) ?? [];
}

export async function getPublishedProduct(slug) {
  'use cache';
  cacheLife('minutes');
  return get(`/products/${encodeURIComponent(slug)}`);
}

export async function getPublicSettings() {
  'use cache';
  cacheLife('minutes');
  return get('/settings/public');
}
