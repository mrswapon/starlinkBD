'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { getPublishedProduct as getProduct, useProducts } from '@/shared/services/contentService';
import { useLang } from '@/shared/i18n/createI18n';

// Global cart store, saved in localStorage (works for guests, syncs across tabs).
// Only { slug, qty } is stored — names and PRICES always come from the catalog,
// and the server must re-price everything at checkout. Later, signed-in users'
// carts can be synced to the API (e.g. PUT /api/v1/cart).

const KEY = 'sb_cart';
export const MAX_QTY = 10;

const SERVER = { ready: false, items: [], open: false };
let state = SERVER;
let started = false;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((i) => i && typeof i.slug === 'string' && Number.isInteger(i.qty) && i.qty > 0)
      .map((i) => ({ slug: i.slug, qty: Math.min(i.qty, MAX_QTY) }));
  } catch {
    return [];
  }
}

function save(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* storage blocked — cart lives for this tab only */
  }
}

function setItems(next) {
  const items = next.filter((i) => getProduct(i.slug)); // drop products that no longer exist
  state = { ...state, items };
  save(items);
  emit();
}

function subscribe(listener) {
  listeners.add(listener);
  if (!started) {
    started = true;
    state = { ready: true, items: load(), open: false };
    window.addEventListener('storage', (e) => {
      if (e.key === KEY) {
        state = { ...state, items: load() };
        emit();
      }
    });
  }
  return () => listeners.delete(listener);
}

// ── actions ──────────────────────────────────────────────────────────────────
export function addToCart(slug, qty = 1) {
  const product = getProduct(slug);
  if (!product || !product.inStock) return false;
  const existing = state.items.find((i) => i.slug === slug);
  const items = existing
    ? state.items.map((i) => (i.slug === slug ? { ...i, qty: Math.min(i.qty + qty, MAX_QTY) } : i))
    : [...state.items, { slug, qty: Math.min(qty, MAX_QTY) }];
  setItems(items);
  return true;
}

export function setQty(slug, qty) {
  if (qty < 1) return removeFromCart(slug);
  setItems(state.items.map((i) => (i.slug === slug ? { ...i, qty: Math.min(qty, MAX_QTY) } : i)));
}

export function removeFromCart(slug) {
  setItems(state.items.filter((i) => i.slug !== slug));
}

export function clearCart() {
  setItems([]);
}

export function openCart() {
  state = { ...state, open: true };
  emit();
}

export function closeCart() {
  state = { ...state, open: false };
  emit();
}

// ── hook ─────────────────────────────────────────────────────────────────────
export function useCart() {
  const snap = useSyncExternalStore(subscribe, () => state, () => SERVER);
  const { products } = useProducts({ lang: useLang() }); // re-derive when admin changes products/prices; names in the visitor's language

  const derived = useMemo(() => {
    const lines = snap.items
      .map((i) => ({ ...i, product: products.find((p) => p.slug === i.slug) }))
      .filter((l) => l.product); // drop products that no longer exist or are hidden
    return {
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal: lines.reduce((sum, l) => sum + l.qty * l.product.price, 0),
    };
  }, [snap.items, products]);

  return { ready: snap.ready, open: snap.open, ...derived };
}
