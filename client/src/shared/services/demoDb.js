// ─────────────────────────────────────────────────────────────────────────────
// DEMO CONTENT DATABASE — browser-only stand-in for MongoDB until Phase 4.
// Admin screens write here; the user website reads from here, so edits show
// up immediately in the same browser (and in other tabs via the storage event).
// Phase 4: contentService.js switches to API calls; this file is deleted.
// ─────────────────────────────────────────────────────────────────────────────

import { SEED } from '@/shared/data/seed';
import { makeOpsSeed } from '@/shared/data/opsSeed';

const KEY = 'sb_demo_db';
export const DB_CHANGE_EVENT = 'sb-demo-db';

let db = null;
const listeners = new Set();

function fresh() {
  return { ...structuredClone(SEED), ...makeOpsSeed() };
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw?.version === SEED.version) return raw;
    // v1 (Phase 2) -> v2: keep the admin's content, add operations data
    if (raw?.version === 1) return { ...raw, ...makeOpsSeed(), version: 2 };
  } catch {}
  return fresh();
}

function emit() {
  listeners.forEach((l) => l());
}

export function subscribe(listener) {
  listeners.add(listener);
  if (!db) {
    db = load();
    window.addEventListener('storage', (e) => {
      if (e.key === KEY) {
        db = load();
        emit();
      }
    });
  }
  return () => listeners.delete(listener);
}

// For services (not render): the loaded database, loading it if needed.
export function readDb() {
  if (!db) db = load();
  return db;
}

// Current data (client). Before the store loads (and on the server) -> SEED.
export function snapshot() {
  return db ?? SEED;
}
export const serverSnapshot = () => SEED;

// Apply a change: `fn` receives a deep copy and returns nothing (mutate) or a new db.
// Saved first, then published — a failed save (e.g. storage full) changes nothing.
export function commit(fn) {
  const current = db ?? load();
  const next = structuredClone(current);
  const result = fn(next) ?? next;
  try {
    localStorage.setItem(KEY, JSON.stringify(result));
  } catch {
    const e = new Error('Demo storage is full. Use smaller images or remove some, then try again.');
    e.code = 'STORAGE_FULL';
    throw e;
  }
  db = result;
  emit();
  window.dispatchEvent(new Event(DB_CHANGE_EVENT));
  return db;
}

export function resetDemoDb() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  db = fresh();
  emit();
}
