'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Admin alerts — one entry per new order, support request or price check.
// DEMO: alerts are saved in the demo database; the admin bell shows them.
// Phase 4: the server creates the alert AND sends the email / SMS to the
// recipients in alertSettings (see backend.md → "New-order alerts").
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo, useSyncExternalStore } from 'react';
import { commit } from './demoDb';
import { useDb } from './contentService';
import { SEED } from '@/shared/data/seed';

export const ALERT_TYPES = {
  order: { label: 'New order', icon: 'cart' },
  request: { label: 'New support request', icon: 'inbox' },
  priceCheck: { label: 'New price check', icon: 'money' },
};

const MAX_ALERTS = 200;
const now = () => new Date().toISOString();
const newId = (p) => `${p}-${crypto.randomUUID().slice(0, 8)}`;

// Call INSIDE a commit() with the new item. href is relative to the admin base.
// channels = what the server would send for this event (from the alert settings).
export function pushAlert(db, { type, title, detail, href }) {
  const settings = { ...SEED.alertSettings, ...db.alertSettings };
  const ev = settings.events?.[type] ?? {};
  const channels = [ev.email && settings.emails.length && 'email', ev.sms && settings.phones.length && 'sms'].filter(Boolean);
  db.alerts = [{ id: newId('al'), type, title, detail, href, channels, createdAt: now() }, ...(db.alerts ?? [])].slice(0, MAX_ALERTS);
}

export function useAlerts(limit = 20) {
  const { db, ready } = useDb();
  const alerts = useMemo(() => (db.alerts ?? []).slice(0, limit), [db.alerts, limit]);
  return { alerts, ready };
}

// ── "seen" marker, per admin, in this browser (Phase 4: saved on the admin) ──
const seenKey = (adminId) => `sb_admin_alerts_seen_${adminId}`;
const seenListeners = new Set();

function readSeen(adminId) {
  try {
    return localStorage.getItem(seenKey(adminId)) ?? '';
  } catch {
    return '';
  }
}

export function useAlertsSeen(adminId) {
  return useSyncExternalStore(
    (l) => {
      seenListeners.add(l);
      return () => seenListeners.delete(l);
    },
    () => (adminId ? readSeen(adminId) : ''),
    () => ''
  );
}

export function markAlertsSeen(adminId) {
  if (!adminId) return;
  try {
    localStorage.setItem(seenKey(adminId), now());
  } catch {}
  seenListeners.forEach((l) => l());
}

// ── alert settings (super admin) ─────────────────────────────────────────────
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BD_PHONE = /^(?:\+?880|0)1[3-9]\d{8}$/;

export function useAlertSettings() {
  const { db, ready } = useDb();
  const settings = useMemo(() => ({ ...SEED.alertSettings, ...db.alertSettings }), [db.alertSettings]);
  return { settings, ready };
}

// err.vars fills {value} in the (translated) message
function fail(message, field, value) {
  const e = new Error(message);
  e.field = field;
  e.vars = { value };
  return e;
}

export async function saveAlertSettings({ emails, phones, events }) {
  await new Promise((r) => setTimeout(r, 300));
  const cleanEmails = [...new Set((emails ?? []).map((e) => String(e).trim().toLowerCase()).filter(Boolean))];
  const cleanPhones = [...new Set((phones ?? []).map((p) => String(p).replace(/[\s-]/g, '')).filter(Boolean))];
  const badEmail = cleanEmails.find((e) => !EMAIL.test(e));
  if (badEmail) throw fail('Check the email address: {value}', 'emails', badEmail);
  const badPhone = cleanPhones.find((p) => !BD_PHONE.test(p));
  if (badPhone) throw fail('Check the phone number: {value}', 'phones', badPhone);
  if (cleanEmails.length > 10 || cleanPhones.length > 10) throw fail('Up to 10 emails and 10 phone numbers.');

  const pick = (ev = {}) => ({ email: !!ev.email, sms: !!ev.sms });
  commit((db) => {
    db.alertSettings = {
      emails: cleanEmails,
      phones: cleanPhones,
      events: { order: pick(events?.order), request: pick(events?.request), priceCheck: pick(events?.priceCheck) },
      updatedAt: now(),
    };
  });
}
