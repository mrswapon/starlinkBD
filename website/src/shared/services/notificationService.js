'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Customer notifications — "your order was received / confirmed / completed /
// cancelled". The server creates them when the order is placed and whenever the
// team changes its status (backend.md §8.7). The website bell shows them.
//   GET /api/v1/notifications · POST /api/v1/notifications/read
// ─────────────────────────────────────────────────────────────────────────────

import useSWR, { mutate } from 'swr';
import { api, fetcher } from '@/shared/lib/api';

// Texts per order status (English = translation key; {no} = order number)
export const ORDER_NOTICE = {
  pending: { title: 'Order {no} received', text: 'Thanks! Our team will call you soon to confirm it.' },
  confirmed: { title: 'Order {no} confirmed', text: 'Our team confirmed your order. We’ll keep you updated.' },
  completed: { title: 'Order {no} completed', text: 'Your order is complete. Thank you for choosing StarlinkBD!' },
  cancelled: { title: 'Order {no} cancelled', text: 'Your order was cancelled. Tap to see the reason.' },
};

// The signed-in customer's notifications (newest first) + unread count.
// email only switches it on; the server knows who is signed in.
export function useMyNotifications(email) {
  const { data } = useSWR(email ? '/notifications' : null, fetcher, { refreshInterval: 60_000, revalidateOnFocus: true });
  const items = data ?? [];
  return { items, unread: items.filter((n) => !n.readAt).length, customerId: email ?? null, ready: !email || data !== undefined };
}

export async function markNotificationsRead() {
  await api('/notifications/read', { method: 'POST' }).catch(() => {});
  await mutate('/notifications');
}
