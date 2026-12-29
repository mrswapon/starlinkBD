'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Content service — the ONLY way screens read or change products, categories,
// plans, stories and site settings.
//   Read:  useProducts(), useProduct(slug), useCategories(), usePlans(), useStories(), useSettings()
//   Write: saveProduct(), deleteProduct(), saveCategory(), ... (admin only)
// All reads and writes go to the API (Steps 4 + 6).
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo } from 'react';
import useSWR, { mutate } from 'swr';
import { api, fetcher } from '@/shared/lib/api';
import { SEED } from '@/shared/data/seed';

const bySort = (a, b) => a.sortOrder - b.sortOrder;


// ── languages ────────────────────────────────────────────────────────────────
// Bangla versions live next to the English field with a `Bn` suffix
// (nameBn, descriptionBn, highlightsBn ...). Website hooks take { lang };
// with 'bn' the Bangla value is used when it is filled in, else the English one.
const filled = (v) => (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : v != null);

export function localize(item, lang) {
  if (!item || lang !== 'bn') return item;
  const out = { ...item };
  for (const [k, v] of Object.entries(item)) {
    if (k.endsWith('Bn') && filled(v)) out[k.slice(0, -2)] = v;
  }
  return out;
}

// ── reading ──────────────────────────────────────────────────────────────────
// Everything comes from the API, cached by SWR:
//   website → GET /api/v1/categories, /products, /products/:slug, /plans, /stories, /settings/public
//   admin   → GET /api/v1/admin/products, /admin/categories, /admin/plans, /admin/stories, /admin/settings
//             ({ all: true } / { admin: true } / useProductById), drafts included.
const SWR_OPTIONS = { revalidateOnFocus: true, dedupingInterval: 5000, keepPreviousData: true };

// { data, ready, error } for an API path (null = don't fetch)
function useApi(key) {
  const { data, error, isLoading } = useSWR(key, fetcher, SWR_OPTIONS);
  return { data, error: error ?? null, ready: key === null || data !== undefined || (!!error && !isLoading) };
}

// Adds derived fields used everywhere: category, inStock, cover
function enrich(p, lang) {
  // nameEn: the English name (orders are recorded in English)
  return { ...localize(p, lang), nameEn: p.name, category: localize(p.category ?? null, lang), inStock: p.stockQty > 0, cover: p.images?.[0]?.url ?? null };
}

// Website: useCategories({ lang }). Admin: useCategories({ admin: true })
export function useCategories({ lang, admin = false } = {}) {
  const api = useApi(admin ? '/admin/categories' : '/categories');
  const categories = useMemo(() => [...(api.data ?? [])].sort(bySort).map((c) => localize(c, lang)), [api.data, lang]);
  return { categories, ready: api.ready, error: api.error };
}

// Website: published products. Admin: { all: true } (includes drafts)
export function useProducts({ all = false, lang } = {}) {
  const api = useApi(all ? '/admin/products' : '/products');
  const products = useMemo(() => (api.data ?? []).map((p) => enrich(p, lang)), [api.data, lang]);
  return { products, ready: api.ready, error: api.error };
}

// Website product page. Unknown / draft slug → product null (ready true)
export function useProduct(slug, { lang } = {}) {
  const api = useApi(slug ? `/products/${encodeURIComponent(slug)}` : null);
  const product = useMemo(() => (api.data ? enrich(api.data, lang) : null), [api.data, lang]);
  return { product, ready: api.ready, error: api.error?.status === 404 ? null : api.error };
}

// Cart: only the products in the cart (GET /products?slugs=a,b,c)
export function useProductsBySlugs(slugs, { lang } = {}) {
  const key = slugs.length ? `/products?slugs=${[...new Set(slugs)].sort().map(encodeURIComponent).join(',')}` : null;
  const api = useApi(key);
  const products = useMemo(() => (api.data ?? []).map((p) => enrich(p, lang)), [api.data, lang]);
  return { products, ready: api.ready, error: api.error };
}

// Admin product form (null = new product, or not found)
export function useProductById(id) {
  const api = useApi(id ? `/admin/products/${encodeURIComponent(id)}` : null);
  return { product: api.data ?? null, ready: api.ready, error: api.error?.status === 404 ? null : api.error };
}

// Plans saved before hardware pricing existed: no hardware cost, no kit fee
export const withPlanDefaults = (p) => ({ hardwareUpfront: 0, kitMonthly: 0, ...p, images: p.images ?? [], cover: p.images?.[0]?.url ?? null });
export const MAX_PLAN_IMAGES = 1; // one photo per plan

// Website: published plans. Admin: { all: true }
export function usePlans({ all = false, lang } = {}) {
  const api = useApi(all ? '/admin/plans' : '/plans');
  const plans = useMemo(() => [...(api.data ?? [])].sort(bySort).map((p) => localize(withPlanDefaults(p), lang)), [api.data, lang]);
  return { plans, ready: api.ready, error: api.error };
}

// Stories hold several images (slides). Older data had one `image` field.
// -> images: [{ url, alt }]; no images = gradient (`bg`) slide.
export function normalizeStory(s) {
  const images = Array.isArray(s.images) ? s.images : s.image ? [{ url: s.image, alt: '' }] : [];
  return { ...s, images, cover: images[0]?.url ?? null };
}

// Website: published stories. Admin: { all: true }
export function useStories({ all = false, lang } = {}) {
  const api = useApi(all ? '/admin/stories' : '/stories');
  const stories = useMemo(() => [...(api.data ?? [])].sort(bySort).map((s) => localize(normalizeStory(s), lang)), [api.data, lang]);
  return { stories, ready: api.ready, error: api.error };
}

// Website: useSettings({ lang }). Admin: useSettings({ admin: true }).
// Missing fields fall back to the seed defaults; with lang 'bn' the filled-in
// Bangla texts (settings.bn) replace the English ones.
export function useSettings({ lang, admin = false } = {}) {
  const api = useApi(admin ? '/admin/settings' : '/settings/public');
  const settings = useMemo(() => {
    const base = { ...SEED.settings, ...(api.data ?? {}) };
    if (lang !== 'bn') return base;
    const bn = Object.fromEntries(Object.entries(base.bn ?? {}).filter(([, v]) => filled(v)));
    return { ...base, ...bn };
  }, [api.data, lang]);
  return { settings, ready: api.ready, error: api.error };
}

// ── writing (admin) ──────────────────────────────────────────────────────────
// Each save calls /api/v1/admin/... (the server checks everything and writes the
// activity log), then refreshes the admin lists AND the website data that show it.
// Errors are ApiError with the server's message + field (forms show them as before).
function refresh(...paths) {
  return mutate((key) => typeof key === 'string' && paths.some((p) => key === p || key.startsWith(`${p}/`) || key.startsWith(`${p}?`)));
}
const save = (path, id, body) => api(id ? `${path}/${encodeURIComponent(id)}` : path, { method: id ? 'PUT' : 'POST', body });
const remove = (path, id) => api(`${path}/${encodeURIComponent(id)}`, { method: 'DELETE' });
const move = (path, id, dir) => api(`${path}/${encodeURIComponent(id)}/move`, { method: 'POST', body: { dir } });

// ── products ─────────────────────────────────────────────────────────────────
export async function saveProduct(input) {
  const saved = await save('/admin/products', input.id, input);
  await refresh('/admin/products', '/products');
  return saved;
}

export async function deleteProduct(id) {
  await remove('/admin/products', id);
  await refresh('/admin/products', '/products');
}

// ── categories ───────────────────────────────────────────────────────────────
export async function saveCategory({ id, name, nameBn }) {
  const saved = await save('/admin/categories', id, { name, nameBn });
  await refresh('/admin/categories', '/categories', '/admin/products', '/products');
  return saved;
}

export async function deleteCategory(id) {
  await remove('/admin/categories', id);
  await refresh('/admin/categories', '/categories');
}

export async function moveCategory(id, dir) {
  await move('/admin/categories', id, dir);
  await refresh('/admin/categories', '/categories');
}

// ── plans ────────────────────────────────────────────────────────────────────
export async function savePlan(input) {
  const saved = await save('/admin/plans', input.id, input);
  await refresh('/admin/plans', '/plans');
  return saved;
}

export async function deletePlan(id) {
  await remove('/admin/plans', id);
  await refresh('/admin/plans', '/plans');
}

export async function movePlan(id, dir) {
  await move('/admin/plans', id, dir);
  await refresh('/admin/plans', '/plans');
}

// ── stories ──────────────────────────────────────────────────────────────────
export const MAX_STORY_IMAGES = 1; // one photo per story

export async function saveStory(input) {
  const saved = await save('/admin/stories', input.id, input);
  await refresh('/admin/stories', '/stories');
  return saved;
}

export async function deleteStory(id) {
  await remove('/admin/stories', id);
  await refresh('/admin/stories', '/stories');
}

export async function moveStory(id, dir) {
  await move('/admin/stories', id, dir);
  await refresh('/admin/stories', '/stories');
}

// ── services (sold on the website home page; one photo each) ──────────────────
export const MAX_SERVICE_IMAGES = 1;

// Website: published services. Admin: { all: true } (drafts too)
export function useServices({ all = false, lang } = {}) {
  const api = useApi(all ? '/admin/services' : '/services');
  const services = useMemo(
    () => [...(api.data ?? [])].sort(bySort).map((s) => ({ ...localize(s, lang), nameEn: s.name, cover: s.images?.[0]?.url ?? null })),
    [api.data, lang]
  );
  return { services, ready: api.ready, error: api.error };
}

export async function saveService(input) {
  const saved = await save('/admin/services', input.id, input);
  await refresh('/admin/services', '/services');
  return saved;
}

export async function deleteService(id) {
  await remove('/admin/services', id);
  await refresh('/admin/services', '/services');
}

export async function moveService(id, dir) {
  await move('/admin/services', id, dir);
  await refresh('/admin/services', '/services');
}

// ── settings ─────────────────────────────────────────────────────────────────
export async function saveSettings(input) {
  const saved = await api('/admin/settings', { method: 'PUT', body: input });
  await refresh('/admin/settings', '/settings/public');
  return saved;
}
