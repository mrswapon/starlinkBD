'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Customer notifications — "your order was received / confirmed / completed /
// cancelled". Created when the order is placed and whenever the team changes
// its status in the admin. The website bell (NotificationBell.jsx) shows them.
// Phase 4: the server creates these in the same places AND emails / texts the
// customer (backend.md → Step 10, §8.7). GET /notifications, POST /notifications/read
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo } from 'react';
import { commit } from './demoDb';
import { useDb } from './contentService';

const MAX_PER_CUSTOMER = 50;
const now = () => new Date().toISOString();
const newId = (p) => `${p}-${crypto.randomUUID().slice(0, 8)}`;

// Texts per order status (English = translation key; {no} = order number)
export const ORDER_NOTICE = {
  pending: { title: 'Order {no} received', text: 'Thanks! Our team will call you soon to confirm it.' },
  confirmed: { title: 'Order {no} confirmed', text: 'Our team confirmed your order. We’ll keep you updated.' },
  completed: { title: 'Order {no} completed', text: 'Your order is complete. Thank you for choosing StarlinkBD!' },
  cancelled: { title: 'Order {no} cancelled', text: 'Your order was cancelled. Tap to see the reason.' },
};

// Call INSIDE a commit() (placeOrder / updateOrderStatus)
export function pushCustomerNotification(db, order, status) {
  if (!order.customerId) return;
  const list = db.notifications ?? [];
  const item = { id: newId('n'), customerId: order.customerId, orderId: order.id, orderNo: order.orderNo, status, reason: status === 'cancelled' ? order.cancelReason ?? '' : '', createdAt: now(), readAt: null };
  const mine = list.filter((n) => n.customerId === order.customerId);
  const others = list.filter((n) => n.customerId !== order.customerId);
  db.notifications = [item, ...mine].slice(0, MAX_PER_CUSTOMER).concat(others);
}

// The signed-in customer's notifications (newest first) + unread count
export function useMyNotifications(email) {
  const { db, ready } = useDb();
  return useMemo(() => {
    const c = email ? db.customers.find((x) => x.email === email.trim().toLowerCase()) : null;
    const items = c ? (db.notifications ?? []).filter((n) => n.customerId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : [];
    return { items, unread: items.filter((n) => !n.readAt).length, customerId: c?.id ?? null, ready };
  }, [db.customers, db.notifications, email, ready]);
}

export function markNotificationsRead(customerId) {
  if (!customerId) return;
  try {
    commit((db) => {
      for (const n of db.notifications ?? []) if (n.customerId === customerId && !n.readAt) n.readAt = now();
    });
  } catch {
    // marking as read must never break the page
  }
}
