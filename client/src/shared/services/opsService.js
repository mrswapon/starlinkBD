'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Operations service — orders, support requests, price checks, customers, admins,
// activity log, dashboard numbers, earnings. Screens only use these hooks and
// functions. Everything calls the API (backend.md Steps 8–9); the server checks
// every rule and writes the activity log.
// ─────────────────────────────────────────────────────────────────────────────

import useSWR, { mutate } from 'swr';
import { api, fetcher } from '@/shared/lib/api';

const SWR = { revalidateOnFocus: true, dedupingInterval: 3000, keepPreviousData: true };

// { data, ready } for an API path (null = don't fetch)
function useApi(key, options) {
  const { data, error, isLoading } = useSWR(key, fetcher, { ...SWR, ...options });
  return { data, error: error ?? null, ready: key === null || data !== undefined || (!!error && !isLoading) };
}

// Refresh every cached list that starts with one of these paths
const refresh = (...paths) => mutate((key) => typeof key === 'string' && paths.some((p) => key === p || key.startsWith(`${p}/`) || key.startsWith(`${p}?`)));

// ── order rules ──────────────────────────────────────────────────────────────
// Orders are handled by phone: no delivery tracking or payment management here.
export const ORDER_FLOW = ['pending', 'confirmed', 'completed'];
const NEXT = { pending: ['confirmed', 'cancelled'], confirmed: ['completed', 'cancelled'], completed: [], cancelled: [] };
export const nextStatuses = (order) => NEXT[order.status] ?? [];

export const REQUEST_STATUSES = {
  support: ['new', 'in_progress', 'resolved'],
  priceCheck: ['new', 'contacted', 'closed'],
};

// ── admin: reading ───────────────────────────────────────────────────────────
export function useOrders() {
  const { data, ready } = useApi('/admin/orders');
  return { orders: data ?? [], ready };
}

export function useOrder(id) {
  const { data, ready } = useApi(id ? `/admin/orders/${encodeURIComponent(id)}` : null);
  return { order: data ?? null, ready };
}

export function useRequests() {
  const s = useApi('/admin/requests');
  const p = useApi('/admin/price-checks');
  return { support: s.data ?? [], priceChecks: p.data ?? [], ready: s.ready && p.ready };
}

export function useCustomers() {
  const { data, ready } = useApi('/admin/customers');
  return { customers: data ?? [], ready };
}

// → { customer, orders, requests, ready }
export function useCustomer(id) {
  const { data, ready } = useApi(id ? `/admin/customers/${encodeURIComponent(id)}` : null);
  return { ready, customer: data?.customer ?? null, orders: data?.orders ?? [], requests: data?.requests ?? [] };
}

// Super admins only (others get an empty list)
export function useAdmins() {
  const { data, ready } = useApi('/admin/admins', { shouldRetryOnError: false });
  return { admins: data ?? [], ready };
}

export function useAuditLogs(limit = 50) {
  const { data, ready } = useApi(`/admin/audit-logs?limit=${limit}`, { shouldRetryOnError: false });
  return { logs: data ?? [], ready };
}

// Sidebar badges (refreshed every minute)
export function useOpsCounts() {
  const { data } = useApi('/admin/counts', { refreshInterval: 60_000 });
  return { ready: !!data, pendingOrders: data?.pendingOrders ?? 0, openRequests: data?.openRequests ?? 0 };
}

// Dashboard numbers (Bangladesh time)
export function useDashboard() {
  const { data } = useApi('/admin/dashboard');
  return data ? { ready: true, ...data } : { ready: false };
}

// Earnings. view: 'day' | 'month' | 'year'; kind: 'all' | 'plan' | 'shop'; basis: 'live' | 'completed'
export function useEarnings({ view = 'day', year, month, kind = 'all', basis = 'live' }) {
  const q = new URLSearchParams({ view, kind, basis });
  if (year !== undefined) q.set('year', String(year));
  if (month !== undefined) q.set('month', String(month));
  const { data } = useApi(`/admin/earnings?${q}`);
  return data ? { ready: true, ...data } : { ready: false };
}

// ── admin: orders ────────────────────────────────────────────────────────────
// reason: only for cancelling (optional). It is shown to the customer.
export async function updateOrderStatus(id, status, reason = '') {
  const saved = await api(`/admin/orders/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status, reason } });
  await refresh('/admin/orders', '/admin/counts', '/admin/dashboard', '/admin/earnings', '/admin/customers', '/admin/alerts', '/admin/products');
  return saved;
}

export async function addOrderNote(id, text) {
  const saved = await api(`/admin/orders/${encodeURIComponent(id)}/notes`, { method: 'POST', body: { text } });
  await refresh(`/admin/orders/${id}`);
  return saved;
}

// ── admin: requests (support form + price checks) ────────────────────────────
const REQUEST_PATH = { support: '/admin/requests', priceCheck: '/admin/price-checks' };

export async function updateRequest(kind, id, patch) {
  const saved = await api(`${REQUEST_PATH[kind]}/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch });
  await refresh(REQUEST_PATH[kind], '/admin/counts', '/admin/dashboard');
  return saved;
}

export async function addRequestNote(kind, id, text) {
  const saved = await api(`${REQUEST_PATH[kind]}/${encodeURIComponent(id)}/notes`, { method: 'POST', body: { text } });
  await refresh(REQUEST_PATH[kind]);
  return saved;
}

// ── admin: customers ─────────────────────────────────────────────────────────
// Blocking signs the customer out everywhere
export async function setCustomerStatus(id, status) {
  const saved = await api(`/admin/customers/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status } });
  await refresh('/admin/customers');
  return saved;
}

// ── admins (super admin) ─────────────────────────────────────────────────────
// The server emails the invite link (it is never shown here)
export async function inviteAdmin({ name, email, role }) {
  const saved = await api('/admin/admins', { method: 'POST', body: { name, email, role } });
  await refresh('/admin/admins', '/admin/audit-logs');
  return saved;
}

export async function resendInvite(id) {
  const saved = await api(`/admin/admins/${encodeURIComponent(id)}/resend-invite`, { method: 'POST' });
  await refresh('/admin/admins', '/admin/audit-logs');
  return saved;
}

// patch: { role } or { status: 'active' | 'disabled' } (disabling an invite cancels it)
export async function updateAdmin(id, patch) {
  const saved = await api(`/admin/admins/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch });
  await refresh('/admin/admins', '/admin/audit-logs');
  return saved;
}

// ── website ──────────────────────────────────────────────────────────────────
// "Talk to our team" → POST /api/v1/support-requests (website = hidden honeypot field)
export async function submitSupportRequest({ name, phone, location, plan, message, website = '' }) {
  return api('/support-requests', { method: 'POST', body: { name, phone, location, plan, message, website } });
}

// Checkout → POST /api/v1/orders. The server reads prices, fees and stock itself.
// kind 'plan': { planId, service }  ·  kind 'shop': { cart: [{ slug, qty }] }
export async function placeOrder({ kind, service = '', planId = '', cart = [], contact, address }) {
  const res = await api('/orders', {
    method: 'POST',
    body: { kind, service, planId, cart: cart.map((l) => ({ slug: l.slug, qty: l.qty })), contact, address },
  });
  await refresh('/orders/mine', '/notifications', '/products');
  return { orderNo: res.orderNo, total: res.total };
}

// "My orders": only the signed-in customer's own orders (the server checks; email switches it on)
export function useMyOrders(email) {
  const { data, ready, error } = useApi(email ? '/orders/mine' : null);
  return { orders: data ?? [], ready: !email || ready, error };
}

// One of the signed-in customer's own orders (null if it isn't theirs)
export function useMyOrder(email, id) {
  const { data, ready } = useApi(email && id ? `/orders/mine/${encodeURIComponent(id)}` : null);
  return { order: data ?? null, ready: !email || ready };
}
