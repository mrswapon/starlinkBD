'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Content service — the ONLY way screens read or change products, categories,
// plans, stories and site settings.
//   Read:  useProducts(), useProduct(slug), useCategories(), usePlans(), useStories(), useSettings()
//   Write: saveProduct(), deleteProduct(), saveCategory(), ... (admin only)
// Today it uses the demo browser database (demoDb.js). Phase 4: the hooks fetch
// from GET /api/v1/... and the write functions call /api/v1/admin/... instead.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo, useSyncExternalStore } from 'react';
import { subscribe, snapshot, serverSnapshot, commit, resetDemoDb, readDb } from './demoDb';
import { slugify } from '@/shared/utils/format';
import { STORY_GRADIENTS, SEED } from '@/shared/data/seed';

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();
const newId = (prefix) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
const bySort = (a, b) => a.sortOrder - b.sortOrder;

function fail(message, field) {
  const e = new Error(message);
  e.field = field;
  return e;
}

// ── reading ──────────────────────────────────────────────────────────────────
export function useDb() {
  const db = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return { db, ready: db !== serverSnapshot() };
}

// Adds derived fields used everywhere: category, inStock, cover
function enrich(p, categories) {
  const category = categories.find((c) => c.id === p.categoryId) ?? null;
  return { ...p, category, inStock: p.stockQty > 0, cover: p.images?.[0]?.url ?? null };
}

export function useCategories() {
  const { db, ready } = useDb();
  const categories = useMemo(() => [...db.categories].sort(bySort), [db.categories]);
  return { categories, ready };
}

// { all: true } includes drafts (admin)
export function useProducts({ all = false } = {}) {
  const { db, ready } = useDb();
  const products = useMemo(() => {
    const list = all ? db.products : db.products.filter((p) => p.status === 'published');
    return [...list].sort(bySort).map((p) => enrich(p, db.categories));
  }, [db.products, db.categories, all]);
  return { products, ready };
}

export function useProduct(slug) {
  const { db, ready } = useDb();
  const product = useMemo(() => {
    const p = db.products.find((x) => x.slug === slug && x.status === 'published');
    return p ? enrich(p, db.categories) : null;
  }, [db.products, db.categories, slug]);
  return { product, ready };
}

export function useProductById(id) {
  const { db, ready } = useDb();
  const product = useMemo(() => db.products.find((p) => p.id === id) ?? null, [db.products, id]);
  return { product, ready };
}

// Sync lookup for non-React code (cart). Published only.
export function getPublishedProduct(slug) {
  const db = readDb();
  const p = db.products.find((x) => x.slug === slug && x.status === 'published');
  return p ? enrich(p, db.categories) : null;
}

// Plans saved before hardware pricing existed: no hardware cost, no kit fee
export const withPlanDefaults = (p) => ({ hardwareUpfront: 0, kitMonthly: 0, ...p });

export function usePlans({ all = false } = {}) {
  const { db, ready } = useDb();
  const plans = useMemo(
    () => [...(all ? db.plans : db.plans.filter((p) => p.status === 'published'))].sort(bySort).map(withPlanDefaults),
    [db.plans, all]
  );
  return { plans, ready };
}

// Stories hold several images (slides). Older data had one `image` field.
// -> images: [{ url, alt }]; no images = gradient (`bg`) slide.
export function normalizeStory(s) {
  const images = Array.isArray(s.images) ? s.images : s.image ? [{ url: s.image, alt: '' }] : [];
  return { ...s, images, cover: images[0]?.url ?? null };
}

// Website: published stories. Admin: { all: true }
export function useStories({ all = false } = {}) {
  const { db, ready } = useDb();
  const stories = useMemo(() => {
    const sorted = [...db.stories].sort(bySort).map(normalizeStory);
    return all ? sorted : sorted.filter((s) => s.status === 'published');
  }, [db.stories, all]);
  return { stories, ready };
}

// Settings saved before a field existed fall back to the seed default
export function useSettings() {
  const { db, ready } = useDb();
  const settings = useMemo(() => ({ ...SEED.settings, ...db.settings }), [db.settings]);
  return { settings, ready };
}

// ── helpers for writing ──────────────────────────────────────────────────────
function upsert(list, item, prefix) {
  if (item.id) {
    const i = list.findIndex((x) => x.id === item.id);
    if (i === -1) throw fail('This item no longer exists. It may have been deleted.');
    list[i] = { ...list[i], ...item, updatedAt: now() };
    return list[i];
  }
  const created = { ...item, id: newId(prefix), sortOrder: Math.max(0, ...list.map((x) => x.sortOrder)) + 1, createdAt: now(), updatedAt: now() };
  list.push(created);
  return created;
}

// Swap sortOrder with the neighbour (dir -1 = up, +1 = down)
function moveIn(list, id, dir) {
  const sorted = [...list].sort(bySort);
  const i = sorted.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= sorted.length) return;
  const a = list.find((x) => x.id === sorted[i].id);
  const b = list.find((x) => x.id === sorted[j].id);
  [a.sortOrder, b.sortOrder] = [b.sortOrder, a.sortOrder];
}

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const cleanList = (arr) => (Array.isArray(arr) ? arr.map(text).filter(Boolean).slice(0, 20) : []);

// ── products ─────────────────────────────────────────────────────────────────
export async function saveProduct(input) {
  await delay();
  const name = text(input.name);
  if (!name) throw fail('Enter a product name.', 'name');
  // Names in Bangla (or other scripts) give an empty slug -> make one automatically
  let slug = slugify(input.slug || name) || null;
  const price = Number(input.price);
  const stockQty = Number(input.stockQty);
  if (!Number.isInteger(price) || price < 0) throw fail('Enter a price in whole taka.', 'price');
  if (!Number.isInteger(stockQty) || stockQty < 0) throw fail('Enter a stock quantity (0 or more).', 'stockQty');

  let saved;
  commit((db) => {
    if (!db.categories.some((c) => c.id === input.categoryId)) throw fail('Choose a category.', 'categoryId');
    if (!slug) {
      const existing = input.id ? db.products.find((p) => p.id === input.id) : null;
      slug = existing?.slug || `product-${crypto.randomUUID().slice(0, 6)}`;
    }
    if (db.products.some((p) => p.slug === slug && p.id !== input.id)) throw fail('Another product already uses this URL. Change it slightly, e.g. add “-2”.', 'slug');
    saved = upsert(db.products, {
      ...(input.id ? { id: input.id } : {}),
      name, slug, price, stockQty,
      categoryId: input.categoryId,
      description: text(input.description),
      highlights: cleanList(input.highlights),
      featured: !!input.featured,
      status: input.status === 'draft' ? 'draft' : 'published',
      images: (input.images ?? []).slice(0, 8),
    }, 'p');
  });
  return saved;
}

export async function deleteProduct(id) {
  await delay();
  commit((db) => {
    db.products = db.products.filter((p) => p.id !== id);
  });
}

// ── categories ───────────────────────────────────────────────────────────────
export async function saveCategory({ id, name }) {
  await delay(200);
  const clean = text(name);
  const slug = slugify(clean);
  if (!clean || !slug) throw fail('Enter a category name.', 'name');
  let saved;
  commit((db) => {
    if (db.categories.some((c) => c.slug === slug && c.id !== id)) throw fail('A category with this name already exists.', 'name');
    saved = upsert(db.categories, { ...(id ? { id } : {}), name: clean, slug }, 'c');
  });
  return saved;
}

export async function deleteCategory(id) {
  await delay(200);
  commit((db) => {
    const used = db.products.filter((p) => p.categoryId === id).length;
    if (used) throw fail(`This category is used by ${used} product${used > 1 ? 's' : ''}. Move them to another category first.`);
    db.categories = db.categories.filter((c) => c.id !== id);
  });
}

export const moveCategory = async (id, dir) => commit((db) => moveIn(db.categories, id, dir));

// ── plans ────────────────────────────────────────────────────────────────────
export async function savePlan(input) {
  await delay();
  const title = text(input.title);
  if (!title) throw fail('Enter a plan name.', 'title');
  const price = input.price === '' || input.price === null || input.price === undefined ? null : Number(input.price);
  if (price !== null && (!Number.isInteger(price) || price < 0)) throw fail('Enter a price in whole taka, or leave empty for “Contact us”.', 'price');
  const hardwareUpfront = Number(input.hardwareUpfront || 0);
  const kitMonthly = Number(input.kitMonthly || 0);
  if (!Number.isInteger(hardwareUpfront) || hardwareUpfront < 0) throw fail('Enter the hardware cost in whole taka (0 if none).', 'hardwareUpfront');
  if (!Number.isInteger(kitMonthly) || kitMonthly < 0) throw fail('Enter the monthly kit fee in whole taka (0 if none).', 'kitMonthly');
  let saved;
  commit((db) => {
    saved = upsert(db.plans, {
      ...(input.id ? { id: input.id } : {}),
      title,
      description: text(input.description),
      price,
      billingPeriod: input.billingPeriod === 'year' ? 'year' : 'month',
      ctaType: input.ctaType === 'quote' ? 'quote' : 'order',
      features: cleanList(input.features),
      hardwareUpfront,
      kitMonthly,
      popular: !!input.popular,
      status: input.status === 'draft' ? 'draft' : 'published',
    }, 'pl');
  });
  return saved;
}

export async function deletePlan(id) {
  await delay(200);
  commit((db) => {
    db.plans = db.plans.filter((p) => p.id !== id);
  });
}

export const movePlan = async (id, dir) => commit((db) => moveIn(db.plans, id, dir));

// ── stories ──────────────────────────────────────────────────────────────────
export const MAX_STORY_IMAGES = 10;

export async function saveStory(input) {
  await delay();
  const title = text(input.title);
  if (!title) throw fail('Enter a title.', 'title');
  const link = text(input.link);
  if (link && !/^(\/|https:\/\/)/.test(link)) throw fail('Links must start with / (a page on this site) or https://', 'link');
  const images = (input.images ?? []).filter((i) => i?.url).slice(0, MAX_STORY_IMAGES);
  let saved;
  commit((db) => {
    const existing = input.id ? db.stories.find((x) => x.id === input.id) : null;
    saved = upsert(db.stories, {
      ...(input.id ? { id: input.id } : {}),
      title,
      caption: text(input.caption),
      link,
      images,
      // fallback background when a story has no images (chosen automatically)
      bg: existing?.bg || STORY_GRADIENTS[db.stories.length % STORY_GRADIENTS.length],
      status: input.status === 'draft' ? 'draft' : 'published',
    }, 's');
    // drop fields from the older story format
    for (const k of ['image', 'tag', 'publishAt', 'expiresAt']) delete saved[k];
  });
  return saved;
}

export async function deleteStory(id) {
  await delay(200);
  commit((db) => {
    db.stories = db.stories.filter((s) => s.id !== id);
  });
}

export const moveStory = async (id, dir) => commit((db) => moveIn(db.stories, id, dir));

// ── settings ─────────────────────────────────────────────────────────────────
const SETTINGS_FIELDS = [
  'phone', 'email', 'office', 'hours', 'heroTitle', 'heroSubtitle', 'setupPrompt', 'anywhereTitle', 'anywhereText',
  'plansTitle', 'plansLead', 'storiesTitle', 'storiesLead', 'contactTitle', 'contactLead', 'shopTitle', 'shopLead',
  'orderInfo', 'orderImportant', 'orderArea', 'footerCopyright', 'footerNote',
];
const REQUIRED_SETTINGS = { plansTitle: 'the Plans heading', storiesTitle: 'the Stories heading', contactTitle: 'the Support heading', shopTitle: 'the Shop heading' };

export async function saveSettings(input) {
  await delay();
  if (!text(input.heroTitle)) throw fail('Enter the hero title.', 'heroTitle');
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(input.email))) throw fail('Enter a valid email address.', 'email');
  const shippingFee = Number(String(input.shippingFee ?? '').replace(/[,\s]/g, '') || 0);
  const deliveryDays = Number(input.deliveryDays || 0);
  if (!Number.isInteger(shippingFee) || shippingFee < 0) throw fail('Enter the shipping fee in whole taka (0 for free).', 'shippingFee');
  if (!Number.isInteger(deliveryDays) || deliveryDays < 1 || deliveryDays > 60) throw fail('Enter delivery time in days (1–60).', 'deliveryDays');
  if (!text(input.anywhereTitle)) throw fail('Enter a title for the second home page card.', 'anywhereTitle');
  for (const [key, what] of Object.entries(REQUIRED_SETTINGS)) {
    if (input[key] !== undefined && !text(input[key])) throw fail(`Enter ${what}.`, key);
  }
  const faqs = (Array.isArray(input.faqs) ? input.faqs : [])
    .map((f) => ({ q: text(f.q).slice(0, 120), a: text(f.a).slice(0, 500) }))
    .filter((f) => f.q || f.a);
  if (faqs.some((f) => !f.q || !f.a)) throw fail('Each FAQ needs both a question and an answer.', 'faqs');
  if (faqs.length > 8) throw fail('Use at most 8 FAQ items.', 'faqs');
  commit((db) => {
    for (const f of SETTINGS_FIELDS) db.settings[f] = text(input[f]);
    db.settings.faqs = faqs;
    db.settings.shippingFee = shippingFee;
    db.settings.deliveryDays = deliveryDays;
    db.settings.updatedAt = now();
  });
}

// Demo only: put everything back to the starting content
export async function resetContent() {
  await delay(200);
  resetDemoDb();
}
