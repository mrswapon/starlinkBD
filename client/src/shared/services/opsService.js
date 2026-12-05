'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Operations service — orders, support requests, customers, admins,
// activity log, dashboard numbers. Same pattern as contentService.js:
// screens only use these hooks and functions. Phase 4: each one calls the API
// (/api/v1/admin/orders, /support-requests, ...) and the server enforces the rules.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo } from 'react';
import { commit, readDb } from './demoDb';
import { useDb, withPlanDefaults } from './contentService';
import { pushAlert } from './alertService';
import { pushCustomerNotification } from './notificationService';
import { SEED } from '@/shared/data/seed';

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();
const newId = (p) => `${p}-${crypto.randomUUID().slice(0, 8)}`;
const clean = (v, max = 1000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function fail(message, field) {
  const e = new Error(message);
  e.field = field;
  return e;
}

// DEMO: who is acting = the signed-in admin (key owned by adminAuthService).
// Phase 4: the server takes this from the session.
function actorName() {
  try {
    return JSON.parse(localStorage.getItem('sb_admin_session'))?.name ?? 'System';
  } catch {
    return 'System';
  }
}

function log(db, action, target) {
  db.auditLogs.unshift({ id: newId('l'), actor: actorName(), action, target, at: now() });
  db.auditLogs = db.auditLogs.slice(0, 300);
}

// ── order rules ──────────────────────────────────────────────────────────────
// Orders are handled by phone: no delivery tracking or payment management here.
export const ORDER_FLOW = ['pending', 'confirmed', 'completed'];
const NEXT = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function nextStatuses(order) {
  return NEXT[order.status] ?? [];
}

// ── reading ──────────────────────────────────────────────────────────────────
const byNewest = (a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '');

export function useOrders() {
  const { db, ready } = useDb();
  const orders = useMemo(() => [...db.orders].sort(byNewest), [db.orders]);
  return { orders, ready };
}

export function useOrder(id) {
  const { db, ready } = useDb();
  return { order: useMemo(() => db.orders.find((o) => o.id === id) ?? null, [db.orders, id]), ready };
}

export function useRequests() {
  const { db, ready } = useDb();
  const support = useMemo(() => [...db.supportRequests].sort(byNewest), [db.supportRequests]);
  const priceChecks = useMemo(() => [...(db.priceChecks ?? [])].sort(byNewest), [db.priceChecks]);
  return { support, priceChecks, ready };
}

function withStats(c, orders) {
  const mine = orders.filter((o) => o.customerId === c.id);
  return { ...c, orderCount: mine.length, totalSpent: mine.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0) };
}

export function useCustomers() {
  const { db, ready } = useDb();
  const customers = useMemo(() => [...db.customers].sort(byNewest).map((c) => withStats(c, db.orders)), [db.customers, db.orders]);
  return { customers, ready };
}

// Website "My orders": the signed-in customer's own orders (Phase 4: GET /api/v1/orders/mine)
export function useMyOrders(email) {
  const { db, ready } = useDb();
  const orders = useMemo(() => {
    if (!email) return [];
    const c = db.customers.find((x) => x.email === email.trim().toLowerCase());
    return c ? db.orders.filter((o) => o.customerId === c.id).sort(byNewest) : [];
  }, [db.customers, db.orders, email]);
  return { orders, ready };
}

// One of the signed-in customer's own orders (null if it isn't theirs)
// Phase 4: GET /api/v1/orders/mine/:id (the server checks ownership)
export function useMyOrder(email, id) {
  const { orders, ready } = useMyOrders(email);
  return { order: useMemo(() => orders.find((o) => o.id === id) ?? null, [orders, id]), ready };
}

export function useCustomer(id) {
  const { db, ready } = useDb();
  return useMemo(() => {
    const c = db.customers.find((x) => x.id === id);
    if (!c) return { customer: null, ready };
    return {
      ready,
      customer: withStats(c, db.orders),
      orders: db.orders.filter((o) => o.customerId === id).sort(byNewest),
      requests: db.supportRequests.filter((r) => r.customerId === id || (r.phone && r.phone === c.phone)).sort(byNewest),
    };
  }, [db.customers, db.orders, db.supportRequests, id, ready]);
}

export function useAdmins() {
  const { db, ready } = useDb();
  const admins = useMemo(() => [...db.admins].sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? '')), [db.admins]);
  return { admins, ready };
}

export function useAuditLogs(limit = 50) {
  const { db, ready } = useDb();
  return { logs: useMemo(() => db.auditLogs.slice(0, limit), [db.auditLogs, limit]), ready };
}

// Counts for sidebar badges
export function useOpsCounts() {
  const { db, ready } = useDb();
  return useMemo(() => ({
    ready,
    pendingOrders: db.orders.filter((o) => o.status === 'pending').length,
    openRequests: db.supportRequests.filter((r) => r.status !== 'resolved').length + (db.priceChecks ?? []).filter((p) => p.status === 'new').length,
  }), [db.orders, db.supportRequests, db.priceChecks, ready]);
}

// Dashboard numbers. Uses the clock, so only computed in the browser (ready).
export function useDashboard() {
  const { db, ready } = useDb();
  return useMemo(() => {
    if (!ready) return { ready };
    const t = new Date();
    const startToday = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
    const startMonth = new Date(t.getFullYear(), t.getMonth(), 1).getTime();
    const startPrevMonth = new Date(t.getFullYear(), t.getMonth() - 1, 1).getTime();
    const ts = (o) => new Date(o.createdAt).getTime();
    const live = db.orders.filter((o) => o.status !== 'cancelled');

    const revenueIn = (from, to) => live.filter((o) => ts(o) >= from && ts(o) < to).reduce((s, o) => s + o.total, 0);
    // same number of days into last month, for a fair comparison
    const prevSameDay = Math.min(startMonth, startPrevMonth + (t.getTime() - startMonth));

    // Revenue per day, last 14 days (oldest first)
    const days = Array.from({ length: 14 }, (_, i) => {
      const from = startToday - (13 - i) * 86400000;
      const dayOrders = live.filter((o) => ts(o) >= from && ts(o) < from + 86400000);
      return { date: new Date(from).toISOString(), revenue: dayOrders.reduce((s, o) => s + o.total, 0), orders: dayOrders.length };
    });

    return {
      ready,
      ordersToday: db.orders.filter((o) => ts(o) >= startToday).length,
      pendingOrders: db.orders.filter((o) => o.status === 'pending').length,
      revenueMonth: revenueIn(startMonth, Infinity),
      revenuePrevMonthToDate: revenueIn(startPrevMonth, prevSameDay),
      newCustomers30d: db.customers.filter((c) => new Date(c.createdAt).getTime() >= t.getTime() - 30 * 86400000).length,
      openSupport: db.supportRequests.filter((r) => r.status !== 'resolved').length,
      lowStock: db.products.filter((p) => p.status === 'published' && p.stockQty < 5).sort((a, b) => a.stockQty - b.stockQty),
      days,
      recentOrders: [...db.orders].sort(byNewest).slice(0, 5),
      openRequests: [...db.supportRequests].filter((r) => r.status !== 'resolved').sort(byNewest).slice(0, 5),
    };
  }, [db, ready]);
}

// ── orders (admin) ───────────────────────────────────────────────────────────
// reason: only for cancelling (optional). It is shown to the customer.
export async function updateOrderStatus(id, status, reason = '') {
  await delay();
  commit((db) => {
    const o = db.orders.find((x) => x.id === id);
    if (!o) throw fail('Order not found.');
    if (!nextStatuses(o).includes(status)) throw fail(`An order that is ${o.status} can’t be changed to ${status}.`);
    const why = status === 'cancelled' ? clean(reason, 300) : '';
    o.status = status;
    o.statusHistory.push({ status, at: now(), by: actorName(), note: why });
    o.updatedAt = now();
    if (status === 'cancelled') {
      o.cancelReason = why;
      // put the items back in stock
      for (const it of o.items) {
        const p = db.products.find((x) => x.id === it.productId);
        if (p) p.stockQty += it.qty;
      }
    }
    // the customer sees it in the website bell (Phase 4: + email / SMS)
    pushCustomerNotification(db, o, status);
    log(db, 'Updated order status', `${o.orderNo} → ${status}`);
  });
}

function addNote(list, id, text) {
  const body = clean(text, 1000);
  if (!body) throw fail('Write a note first.', 'note');
  const item = list.find((x) => x.id === id);
  if (!item) throw fail('Not found.');
  item.notes.push({ id: newId('n'), text: body, by: actorName(), at: now() });
}

export async function addOrderNote(id, text) {
  await delay(200);
  commit((db) => addNote(db.orders, id, text));
}

// ── requests (admin) ─────────────────────────────────────────────────────────
const REQUEST_LIST = { support: 'supportRequests', priceCheck: 'priceChecks' };
export const REQUEST_STATUSES = {
  support: ['new', 'in_progress', 'resolved'],
  priceCheck: ['new', 'contacted', 'closed'],
};

export async function updateRequest(kind, id, patch) {
  await delay(200);
  commit((db) => {
    const r = db[REQUEST_LIST[kind]].find((x) => x.id === id);
    if (!r) throw fail('Request not found.');
    if (patch.status !== undefined) {
      if (!REQUEST_STATUSES[kind].includes(patch.status)) throw fail('Unknown status.');
      r.status = patch.status;
    }
    if (patch.assignedTo !== undefined) {
      if (patch.assignedTo && !db.admins.some((a) => a.id === patch.assignedTo && a.status === 'active')) throw fail('Choose an active admin.');
      r.assignedTo = patch.assignedTo || null;
    }
    log(db, `Updated ${kind} request`, `${r.name ?? r.address} → ${r.status}`);
  });
}

export async function addRequestNote(kind, id, text) {
  await delay(200);
  commit((db) => addNote(db[REQUEST_LIST[kind]], id, text));
}

// ── customers (admin) ────────────────────────────────────────────────────────
export async function setCustomerStatus(id, status) {
  await delay(200);
  commit((db) => {
    const c = db.customers.find((x) => x.id === id);
    if (!c) throw fail('Customer not found.');
    c.status = status === 'blocked' ? 'blocked' : 'active';
    log(db, c.status === 'blocked' ? 'Blocked customer' : 'Unblocked customer', c.name);
  });
}

// ── admins (super admin) ─────────────────────────────────────────────────────
const INVITE_DAYS = 7;

function activeSuperAdmins(db) {
  return db.admins.filter((a) => a.role === 'super_admin' && a.status === 'active').length;
}

export async function inviteAdmin({ name, email, role }) {
  await delay();
  const e = clean(email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw fail('Enter a valid email address.', 'email');
  if (!clean(name)) throw fail('Enter their name.', 'name');
  let invite;
  commit((db) => {
    if (db.admins.some((a) => a.email === e)) throw fail('This email already has an admin account.', 'email');
    invite = {
      id: newId('a'), name: clean(name, 80), email: e, role: role === 'super_admin' ? 'super_admin' : 'admin',
      status: 'invited', inviteToken: crypto.randomUUID(), inviteExpires: new Date(Date.now() + INVITE_DAYS * 86400000).toISOString(),
      createdAt: now(), lastLoginAt: null,
    };
    db.admins.push(invite);
    log(db, 'Invited admin', `${invite.name} (${e})`);
  });
  return invite; // Phase 4: the server emails the link; the token is never shown in the UI
}

export async function resendInvite(id) {
  await delay(200);
  let token;
  commit((db) => {
    const a = db.admins.find((x) => x.id === id && x.status === 'invited');
    if (!a) throw fail('Invite not found.');
    a.inviteToken = token = crypto.randomUUID();
    a.inviteExpires = new Date(Date.now() + INVITE_DAYS * 86400000).toISOString();
    log(db, 'Re-sent admin invite', a.email);
  });
  return token;
}

export async function updateAdmin(id, patch, selfId) {
  await delay(200);
  commit((db) => {
    const a = db.admins.find((x) => x.id === id);
    if (!a) throw fail('Admin not found.');
    if (id === selfId) throw fail('You can’t change your own role or access.');
    if (patch.role) {
      if (a.role === 'super_admin' && patch.role !== 'super_admin' && a.status === 'active' && activeSuperAdmins(db) <= 1) throw fail('There must be at least one active super admin.');
      a.role = patch.role === 'super_admin' ? 'super_admin' : 'admin';
      log(db, 'Changed admin role', `${a.name} → ${a.role === 'super_admin' ? 'Super admin' : 'Admin'}`);
    }
    if (patch.status) {
      if (patch.status === 'disabled' && a.role === 'super_admin' && activeSuperAdmins(db) <= 1) throw fail('There must be at least one active super admin.');
      if (patch.status === 'disabled' && a.status === 'invited') {
        db.admins = db.admins.filter((x) => x.id !== id);
        log(db, 'Cancelled admin invite', a.email);
        return;
      }
      a.status = patch.status === 'disabled' ? 'disabled' : 'active';
      log(db, a.status === 'disabled' ? 'Deactivated admin' : 'Reactivated admin', a.name);
    }
  });
}

// Used by adminAuthService (sign-in, invites, profile)
export function findAdminByEmail(email) {
  return readDb().admins.find((a) => a.email === email.trim().toLowerCase()) ?? null;
}
export function findInvite(token) {
  const a = readDb().admins.find((x) => x.status === 'invited' && x.inviteToken === token);
  return a && new Date(a.inviteExpires).getTime() > Date.now() ? a : null;
}
export function activateAdmin(id, name) {
  commit((db) => {
    const a = db.admins.find((x) => x.id === id);
    a.status = 'active';
    a.name = clean(name, 80) || a.name;
    delete a.inviteToken;
    delete a.inviteExpires;
    db.auditLogs.unshift({ id: newId('l'), actor: a.name, action: 'Accepted invite', target: a.email, at: now() });
  });
}
export function recordAdminLogin(id) {
  commit((db) => {
    const a = db.admins.find((x) => x.id === id);
    if (a) a.lastLoginAt = now();
  });
}
export function renameAdmin(id, name) {
  commit((db) => {
    const a = db.admins.find((x) => x.id === id);
    if (a) a.name = clean(name, 80);
  });
}

// ── public (user website) ────────────────────────────────────────────────────
export async function submitSupportRequest({ name, phone, location, plan, message, customerId = null }) {
  await delay(400);
  commit((db) => {
    const request = {
      id: newId('sr'), name: clean(name, 80), phone: clean(phone, 20), location: clean(location, 80), plan: clean(plan, 40),
      message: clean(message, 1000), customerId, status: 'new', assignedTo: null, notes: [], createdAt: now(),
    };
    db.supportRequests.unshift(request);
    pushAlert(db, { type: 'request', title: request.name, detail: [request.location, request.phone].filter(Boolean).join(' · '), href: `/requests?open=${request.id}` });
  });
}

// ── customer orders (website checkout) ───────────────────────────────────────
// kind 'plan': a plan from the Start flow (/start -> /start/checkout)
// kind 'shop': the cart (/cart -> /checkout)
// Prices, fees and stock are worked out HERE from the catalog — never trusted
// from the browser. No payment: the team calls the customer to confirm.
// Phase 4: POST /api/v1/orders (the server does exactly this).
export async function placeOrder({ kind, service = '', planId = '', cart = [], contact, address }) {
  await delay(500);
  const email = clean(contact?.email, 120).toLowerCase();
  const name = [clean(contact?.firstName, 40), clean(contact?.lastName, 40)].filter(Boolean).join(' ');
  const phone = clean(contact?.phone, 20);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name || !phone) throw fail('Please complete your contact information.');
  if (!clean(address?.line1) || !clean(address?.city) || !clean(address?.district)) throw fail('Please complete your shipping address.');

  let placed;
  commit((db) => {
    const settings = { ...SEED.settings, ...db.settings };
    let items = [];
    let monthly = null;

    if (kind === 'plan') {
      const found = db.plans.find((p) => p.id === planId && p.status === 'published');
      if (!found) throw fail('This plan is no longer available. Please choose another one.');
      const plan = withPlanDefaults(found);
      items = [{ productId: `plan:${plan.id}`, slug: '', name: `${plan.title} — Starlink kit`, price: plan.hardwareUpfront, qty: 1 }];
      monthly = { plan: plan.title, service: plan.price, kit: plan.kitMonthly, period: plan.billingPeriod };
    } else {
      for (const line of cart) {
        const p = db.products.find((x) => x.slug === line.slug && x.status === 'published');
        const qty = Math.max(1, Math.min(10, Number(line.qty) || 1));
        if (!p) throw fail('An item in your cart is no longer available. Please check your cart.');
        if (p.stockQty < qty) throw fail(`Only ${p.stockQty} × ${p.name} left in stock. Please update your cart.`);
        items.push({ productId: p.id, slug: p.slug, name: p.name, price: p.price, qty });
      }
      if (!items.length) throw fail('Your cart is empty.');
      for (const it of items) db.products.find((x) => x.id === it.productId).stockQty -= it.qty;
    }

    // customer record (created if new)
    let customer = db.customers.find((c) => c.email === email);
    if (!customer) {
      customer = { id: newId('u'), email, name, phone, district: '', status: 'active', emailVerified: false, createdAt: now(), lastLoginAt: null };
      db.customers.push(customer);
    }
    if (customer.status === 'blocked') throw fail('This account can’t place orders. Please contact support.');
    customer.phone = customer.phone || phone;
    customer.district = clean(address.district, 60);

    const subtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
    const deliveryFee = settings.shippingFee;
    const lastNo = Math.max(1000, ...db.orders.map((o) => Number(String(o.orderNo).replace(/\D/g, '')) || 0));
    const shippingAddress = {
      line1: clean(address.line1, 120), line2: clean(address.line2, 120), line3: clean(address.line3, 120),
      city: clean(address.city, 60), district: clean(address.district, 60), postcode: clean(address.postcode, 10), country: 'Bangladesh',
    };
    placed = {
      id: newId('o'),
      orderNo: `SB-${lastNo + 1}`,
      kind: kind === 'plan' ? 'plan' : 'shop',
      service: kind === 'plan' ? clean(service, 20) : '',
      customerId: customer.id,
      customerName: name,
      email,
      phone,
      address: [shippingAddress.line1, shippingAddress.line2, shippingAddress.line3, shippingAddress.city, shippingAddress.district, shippingAddress.postcode].filter(Boolean).join(', '),
      shippingAddress,
      items,
      monthly,
      subtotal,
      deliveryFee,
      installation: false,
      installationFee: 0,
      total: subtotal + deliveryFee,
      status: 'pending',
      cancelReason: '',
      statusHistory: [{ status: 'pending', at: now(), by: 'Customer', note: '' }],
      notes: [],
      createdAt: now(),
      updatedAt: now(),
    };
    db.orders.unshift(placed);
    pushCustomerNotification(db, placed, 'pending');
    pushAlert(db, { type: 'order', title: `${placed.orderNo} · ${name}`, detail: `৳ ${new Intl.NumberFormat('en-IN').format(placed.total)} · ${shippingAddress.district}`, href: `/orders/${placed.id}` });
  });
  return { orderNo: placed.orderNo, total: placed.total };
}


// Customer records for the user auth service
export function customerByEmail(email) {
  return readDb().customers.find((c) => c.email === email.trim().toLowerCase()) ?? null;
}

export function upsertCustomer({ email, ...fields }) {
  const key = email.trim().toLowerCase();
  let saved;
  commit((db) => {
    let c = db.customers.find((x) => x.email === key);
    if (!c) {
      c = { id: newId('u'), email: key, name: key.split('@')[0], phone: '', district: '', status: 'active', emailVerified: false, createdAt: now(), lastLoginAt: null };
      db.customers.push(c);
    }
    for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== '') c[k] = v;
    saved = c;
  });
  return saved;
}
