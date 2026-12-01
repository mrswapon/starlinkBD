// Sample operations data for the demo (orders, customers, requests, admins).
// Generated relative to "now" the first time the demo database is created, so the
// dashboard always has recent numbers. Deterministic (same output for the same day).
// Phase 4: real data comes from the API; this file is deleted.

import { SEED } from './seed';

// Small seeded random generator -> same sample data every time
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const NAMES = [
  'Rahim Uddin', 'Karim Ahmed', 'Farhana Akter', 'Tanvir Hasan', 'Sadia Islam', 'Mahmud Hossain', 'Ayesha Siddika',
  'Shakil Ahmed', 'Rumana Begum', 'Jahid Hasan', 'Mitu Rani Das', 'Arif Chowdhury', 'Nasrin Sultana', 'Habib Rahman',
];
const DISTRICTS = ['Dhaka', 'Sylhet', 'Chattogram', 'Khulna', 'Rajshahi', 'Barishal', 'Cox’s Bazar', 'Rangpur', 'Mymensingh', 'Bandarban'];
const STREETS = ['House 12, Road 5', 'Flat 4B, Lake View', 'Village Charpara', 'Tea Estate Office', 'Ghat Road', 'Sector 7', 'Resort Lane'];
const MESSAGES = [
  'Need internet for our tea garden office, about 15 users.',
  'Do you cover river ships on the Meghna route?',
  'Looking for a plan for a small resort, 20 rooms.',
  'Our factory is outside the fiber area. Can you install next week?',
  'Want to know the price of installation on a rooftop.',
  'Is the Mini Kit good for a fishing boat?',
  'Need a quote for 3 branch offices.',
  'Can I pay with bKash?',
  'Internet is slow in heavy rain, any advice?',
];

const iso = (t) => new Date(t).toISOString();
const DAY = 86400000;

export function makeOpsSeed(now = Date.now()) {
  const r = rng(Math.floor(now / DAY));
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const products = SEED.products;

  // Customers
  const customers = NAMES.map((name, i) => {
    const createdAt = now - Math.floor(r() * 90 + 1) * DAY;
    return {
      id: `u${i + 1}`,
      name,
      email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
      phone: `01${7 + (i % 3)}${String(10000000 + Math.floor(r() * 89999999))}`,
      district: pick(DISTRICTS),
      status: i === 9 ? 'blocked' : 'active',
      emailVerified: i !== 4,
      createdAt: iso(createdAt),
      lastLoginAt: iso(createdAt + Math.floor(r() * 20) * DAY),
    };
  });

  // Orders over the last ~45 days, a few today
  const FLOW = ['pending', 'confirmed', 'shipped', 'delivered', 'installed'];
  const orders = Array.from({ length: 30 }, (_, i) => {
    const ageDays = i < 3 ? 0 : Math.floor(r() * 45);
    const placedAt = now - ageDays * DAY - Math.floor(r() * 8 * 3600000);
    const customer = customers[Math.floor(r() * customers.length)];
    const count = 1 + Math.floor(r() * 2);
    const items = Array.from({ length: count }, () => {
      const p = products[Math.floor(r() * products.length)];
      return { productId: p.id, slug: p.slug, name: p.name, price: p.price, qty: 1 + (r() < 0.2 ? 1 : 0) };
    }).filter((it, idx, arr) => arr.findIndex((x) => x.productId === it.productId) === idx);
    const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
    const installation = r() < 0.55;
    const deliveryFee = subtotal > 30000 ? 0 : 500;
    const installationFee = installation ? 2500 : 0;
    // Older orders are further along
    let stage = Math.min(FLOW.length - 1, Math.floor(ageDays / 4));
    if (!installation && stage === 4) stage = 3;
    const cancelled = ageDays > 2 && r() < 0.08;
    const status = cancelled ? 'cancelled' : FLOW[stage];
    const statusHistory = FLOW.slice(0, cancelled ? 1 : stage + 1).map((s, k) => ({ status: s, at: iso(placedAt + k * 1.5 * DAY), by: k === 0 ? 'Customer' : 'Super Admin', note: '' }));
    if (cancelled) statusHistory.push({ status: 'cancelled', at: iso(placedAt + DAY), by: 'Super Admin', note: 'Customer asked to cancel.' });
    const paymentMethod = r() < 0.6 ? 'cod' : 'bkash';
    return {
      id: `o${i + 1}`,
      orderNo: `SB-${String(1001 + i)}`,
      customerId: customer.id,
      customerName: customer.name,
      email: customer.email,
      phone: customer.phone,
      address: `${pick(STREETS)}, ${customer.district}`,
      items,
      subtotal,
      deliveryFee,
      installation,
      installationFee,
      total: subtotal + deliveryFee + installationFee,
      paymentMethod,
      paymentStatus: cancelled ? 'unpaid' : paymentMethod === 'bkash' || ['delivered', 'installed'].includes(status) ? 'paid' : 'unpaid',
      status,
      statusHistory,
      notes: [],
      createdAt: iso(placedAt),
      updatedAt: statusHistory.at(-1).at,
    };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const supportRequests = MESSAGES.map((message, i) => {
    const c = customers[(i * 3) % customers.length];
    return {
      id: `sr${i + 1}`,
      name: c.name,
      phone: c.phone,
      location: c.district,
      plan: pick(['Home', 'Business', 'Fixed site', 'Not sure yet']),
      message,
      customerId: i % 2 ? c.id : null,
      status: i < 4 ? 'new' : i < 6 ? 'in_progress' : 'resolved',
      assignedTo: i >= 4 && i < 6 ? 'a2' : null,
      notes: [],
      createdAt: iso(now - i * 1.7 * DAY - Math.floor(r() * 5 * 3600000)),
    };
  });

  const coverageRequests = Array.from({ length: 7 }, (_, i) => ({
    id: `cv${i + 1}`,
    address: `${pick(STREETS)}, ${pick(DISTRICTS)}`,
    email: i % 3 === 0 ? customers[i].email : '',
    status: i < 3 ? 'new' : i < 5 ? 'contacted' : 'closed',
    assignedTo: null,
    notes: [],
    createdAt: iso(now - i * 2.3 * DAY - Math.floor(r() * 6 * 3600000)),
  }));

  // The demo super admin's password is in adminAuthService (DEMO_ADMIN)
  const admins = [
    { id: 'a1', name: 'Super Admin', email: 'admin@starlinkbd.test', role: 'super_admin', status: 'active', createdAt: iso(now - 120 * DAY), lastLoginAt: null },
    { id: 'a2', name: 'Nusrat Jahan', email: 'nusrat@starlinkbd.test', role: 'admin', status: 'active', createdAt: iso(now - 60 * DAY), lastLoginAt: iso(now - 2 * DAY) },
  ];

  const auditLogs = [
    { id: 'l1', actor: 'Super Admin', action: 'Invited admin', target: 'Nusrat Jahan', at: iso(now - 60 * DAY) },
    { id: 'l2', actor: 'Nusrat Jahan', action: 'Updated order status', target: `${orders[5]?.orderNo} → ${orders[5]?.status}`, at: iso(now - 2 * DAY) },
  ];

  return { customers, orders, supportRequests, coverageRequests, admins, auditLogs };
}
