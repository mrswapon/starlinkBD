'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Admin alerts — one per new order, support request or price check, created by
// the server (backend.md §8.6). The admin bell + Admin → Alerts read them here.
// Email / SMS sending to the recipients in the alert settings = Step 10.
// ─────────────────────────────────────────────────────────────────────────────

import useSWR, { mutate } from 'swr';
import { api, fetcher } from '@/shared/lib/api';

export const ALERT_TYPES = {
  order: { label: 'New order', icon: 'cart' },
  request: { label: 'New support request', icon: 'inbox' },
  priceCheck: { label: 'New price check', icon: 'money' },
};

const alertsKey = (limit) => `/admin/alerts?limit=${limit}`;
const refreshAlerts = () => mutate((key) => typeof key === 'string' && key.startsWith('/admin/alerts'));

// Newest alerts (checked again every 30 s and when the tab gets focus)
export function useAlerts(limit = 20) {
  const { data } = useSWR(alertsKey(limit), fetcher, { refreshInterval: 30_000, revalidateOnFocus: true });
  return { alerts: data?.items ?? [], seenAt: data?.seenAt ?? null, ready: data !== undefined };
}

// When this admin last opened the bell (ISO string; '' = never). Saved on the server.
export function useAlertsSeen() {
  const { data } = useSWR(alertsKey(12), fetcher, { refreshInterval: 30_000 });
  return data?.seenAt ? new Date(data.seenAt).toISOString() : '';
}

export async function markAlertsSeen() {
  await api('/admin/alerts/seen', { method: 'POST' }).catch(() => {});
  await refreshAlerts();
}

// ── alert settings (super admin) ─────────────────────────────────────────────
const DEFAULT_SETTINGS = { emails: [], phones: [], events: { order: { email: true, sms: true }, request: { email: true, sms: false }, priceCheck: { email: true, sms: false } } };

export function useAlertSettings() {
  const { data } = useSWR('/admin/alert-settings', fetcher);
  return { settings: data ?? DEFAULT_SETTINGS, ready: data !== undefined };
}

// Errors: err.message may contain {value}; err.vars fills it in for the translated text
export async function saveAlertSettings({ emails, phones, events }) {
  try {
    const saved = await api('/admin/alert-settings', { method: 'PUT', body: { emails, phones, events } });
    await mutate('/admin/alert-settings', saved, { revalidate: false });
    return saved;
  } catch (err) {
    err.vars = err.details ?? undefined;
    throw err;
  }
}
