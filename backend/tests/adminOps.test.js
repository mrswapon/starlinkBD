// Step 9: admin operations — orders (status + restock + notes), requests, customers,
// dashboard / counts / earnings, setup pricing, alerts, admins + invites, customer notifications.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import argon2 from 'argon2';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const sent = [];
vi.mock('../src/services/mailer.js', () => ({ sendMail: async (m) => { sent.push(m); }, verifyMail: async () => ({ ok: true }), closeMail: () => {} }));

const { createApp } = await import('../src/app.js');
const M = await import('../src/models/index.js');
const app = createApp();
let rs;
let boss; // super admin agent
let nadia; // customer agent
let kit;
const contact = { email: 'nadia@example.com', firstName: 'Nadia', lastName: 'Islam', phone: '01712345678' };
const address = { line1: 'House 7', city: 'Dhaka', district: 'Dhaka' };
const lastCode = () => sent.at(-1).text.match(/\b(\d{6})\b/)[1];

async function adminAgent(email, role = 'super_admin', password = 'Start-pass-2026') {
  if (!(await M.Admin.exists({ email }))) await M.Admin.create({ name: email.split('@')[0], email, passwordHash: await argon2.hash(password), role, status: 'active' });
  const agent = request.agent(app);
  const s1 = await agent.post('/api/v1/admin/auth/login').send({ email, password });
  await agent.post('/api/v1/admin/auth/login/verify').send({ loginToken: s1.body.data.loginToken, code: lastCode() });
  return agent;
}

async function order(qty = 1) {
  return (await nadia.post('/api/v1/orders').send({ kind: 'shop', cart: [{ slug: 'standard-kit', qty }], contact, address })).body.data.order;
}

beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(rs.getUri('starlinkbd'));
  for (const Model of Object.values(M)) await Model.syncIndexes();
  boss = await adminAgent('boss@starlinkbd.test');
  await M.Customer.create({ name: 'Nadia Islam', email: 'nadia@example.com', phone: '01712345678', passwordHash: await argon2.hash('river-tea-77'), emailVerified: true });
  nadia = request.agent(app);
  await nadia.post('/api/v1/auth/login').send({ email: 'nadia@example.com', password: 'river-tea-77' });
}, 120_000);

beforeEach(async () => {
  sent.length = 0;
  await Promise.all([M.Product.deleteMany({}), M.Category.deleteMany({}), M.Order.deleteMany({}), M.Counter.deleteMany({}), M.Alert.deleteMany({}), M.Notification.deleteMany({}), M.SupportRequest.deleteMany({}), M.PriceCheck.deleteMany({}), M.Pricing.deleteMany({}), M.AuditLog.deleteMany({})]);
  const cat = await M.Category.create({ name: 'Kits', slug: 'kits' });
  kit = await M.Product.create({ name: 'Standard Kit', nameBn: 'স্ট্যান্ডার্ড কিট', slug: 'standard-kit', category: cat._id, price: 52000, stockQty: 4, status: 'published' });
});

afterAll(async () => {
  await mongoose.disconnect();
  await rs?.stop();
});

describe('Step 9 — orders', () => {
  it('confirm + cancel in the admin → the customer sees the status and the reason in My orders; cancel restocks', async () => {
    const a = await order(1);
    const b = await order(2);
    expect((await M.Product.findById(kit._id)).stockQty).toBe(1);

    const conf = await boss.patch(`/api/v1/admin/orders/${a.id}/status`).send({ status: 'confirmed' });
    expect(conf.body.data).toMatchObject({ status: 'confirmed', statusHistory: [{ status: 'pending' }, { status: 'confirmed', by: 'boss' }] });
    const canc = await boss.patch(`/api/v1/admin/orders/${b.id}/status`).send({ status: 'cancelled', reason: 'Product out of stock' });
    expect(canc.body.data).toMatchObject({ status: 'cancelled', cancelReason: 'Product out of stock' });
    expect((await M.Product.findById(kit._id)).stockQty).toBe(3); // 2 put back

    const mine = (await nadia.get('/api/v1/orders/mine')).body.data;
    expect(mine.find((o) => o.id === a.id).status).toBe('confirmed');
    expect(mine.find((o) => o.id === b.id)).toMatchObject({ status: 'cancelled', cancelReason: 'Product out of stock' });

    // the customer's bell
    const bell = (await nadia.get('/api/v1/notifications')).body.data;
    expect(bell.map((n) => n.status)).toEqual(['cancelled', 'confirmed', 'pending', 'pending']);
    expect(bell[0].reason).toBe('Product out of stock');
    await nadia.post('/api/v1/notifications/read');
    expect((await nadia.get('/api/v1/notifications')).body.data.every((n) => n.readAt)).toBe(true);
    expect(await M.AuditLog.countDocuments({ action: 'Updated order status' })).toBe(2);
  });

  it('only the allowed moves (409 otherwise); notes are for the team only', async () => {
    const o = await order();
    expect((await boss.patch(`/api/v1/admin/orders/${o.id}/status`).send({ status: 'completed' })).status).toBe(409);
    await boss.patch(`/api/v1/admin/orders/${o.id}/status`).send({ status: 'confirmed' });
    await boss.patch(`/api/v1/admin/orders/${o.id}/status`).send({ status: 'completed' });
    expect((await boss.patch(`/api/v1/admin/orders/${o.id}/status`).send({ status: 'cancelled' })).status).toBe(409);
    expect((await boss.post(`/api/v1/admin/orders/${o.id}/notes`).send({ text: ' ' })).body.field).toBe('note');
    const noted = await boss.post(`/api/v1/admin/orders/${o.id}/notes`).send({ text: 'Called, all good' });
    expect(noted.body.data.notes[0]).toMatchObject({ text: 'Called, all good', by: 'boss' });
    expect(JSON.stringify((await nadia.get(`/api/v1/orders/mine/${o.id}`)).body)).not.toMatch(/Called, all good/);
    expect((await boss.get('/api/v1/admin/orders')).body.data[0]).toMatchObject({ orderNo: o.orderNo, customerId: expect.any(String) });
    expect((await nadia.get('/api/v1/admin/orders')).status).toBe(401); // customers can't
  });
});

describe('Step 9 — requests, customers, dashboard', () => {
  it('support requests + price checks: status, assignee, notes', async () => {
    await request(app).post('/api/v1/support-requests').send({ name: 'Karim', phone: '01811223344', location: 'Sylhet' });
    await nadia.post('/api/v1/price-checks').send({ address: 'Zindabazar, Sylhet' });
    const [req1] = (await boss.get('/api/v1/admin/requests')).body.data;
    const [lead] = (await boss.get('/api/v1/admin/price-checks')).body.data;
    expect((await boss.get('/api/v1/admin/counts')).body.data).toEqual({ pendingOrders: 0, openRequests: 2 });
    const me = (await boss.get('/api/v1/admin/auth/me')).body.data.admin;
    expect((await boss.patch(`/api/v1/admin/requests/${req1.id}`).send({ status: 'nope' })).status).toBe(400);
    expect((await boss.patch(`/api/v1/admin/requests/${req1.id}`).send({ assignedTo: String(new mongoose.Types.ObjectId()) })).status).toBe(400);
    expect((await boss.patch(`/api/v1/admin/requests/${req1.id}`).send({ status: 'resolved', assignedTo: me.id })).body.data).toMatchObject({ status: 'resolved', assignedTo: me.id });
    expect((await boss.patch(`/api/v1/admin/price-checks/${lead.id}`).send({ status: 'contacted' })).body.data.status).toBe('contacted');
    expect((await boss.post(`/api/v1/admin/price-checks/${lead.id}/notes`).send({ text: 'Visit on Sunday' })).body.data.notes).toHaveLength(1);
    expect((await boss.get('/api/v1/admin/counts')).body.data.openRequests).toBe(0);
  });

  it('customers: order count + spent, detail, block signs them out and stops orders', async () => {
    await order(1);
    const o2 = await order(1);
    await boss.patch(`/api/v1/admin/orders/${o2.id}/status`).send({ status: 'cancelled' });
    const list = (await boss.get('/api/v1/admin/customers')).body.data;
    const c = list.find((x) => x.email === 'nadia@example.com');
    expect(c).toMatchObject({ orderCount: 2, totalSpent: 52000 + 0 }); // shipping fee 0 (no settings) + cancelled not counted
    const detail = (await boss.get(`/api/v1/admin/customers/${c.id}`)).body.data;
    expect(detail.orders).toHaveLength(2);
    expect(JSON.stringify(detail)).not.toMatch(/passwordHash/);

    await boss.patch(`/api/v1/admin/customers/${c.id}/status`).send({ status: 'blocked' });
    expect((await nadia.get('/api/v1/orders/mine')).status).toBe(401);
    expect((await request(app).post('/api/v1/auth/login').send({ email: 'nadia@example.com', password: 'river-tea-77' })).body.code).toBe('BLOCKED');
    await boss.patch(`/api/v1/admin/customers/${c.id}/status`).send({ status: 'active' });
    nadia = request.agent(app);
    expect((await nadia.post('/api/v1/auth/login').send({ email: 'nadia@example.com', password: 'river-tea-77' })).status).toBe(200);
  });

  it('dashboard + earnings', async () => {
    await order(1);
    const o = await order(1);
    await boss.patch(`/api/v1/admin/orders/${o.id}/status`).send({ status: 'cancelled' });
    const d = (await boss.get('/api/v1/admin/dashboard')).body.data;
    expect(d).toMatchObject({ ordersToday: 2, pendingOrders: 1, revenueMonth: 52000 });
    expect(d.days).toHaveLength(14);
    expect(d.days.at(-1)).toMatchObject({ revenue: 52000, orders: 1 });
    expect(d.lowStock[0]).toMatchObject({ name: 'Standard Kit', stockQty: 3 });
    expect(d.recentOrders).toHaveLength(2);

    const e = (await boss.get('/api/v1/admin/earnings?view=day')).body.data;
    expect(e.totals).toMatchObject({ revenue: 52000, orders: 1, shop: 52000, cancelled: 1, cancelledAmount: 52000 });
    expect(e.rows.length).toBeGreaterThanOrEqual(28);
    const m = (await boss.get('/api/v1/admin/earnings?view=month&basis=completed')).body.data;
    expect(m.rows).toHaveLength(12);
    expect(m.totals.revenue).toBe(0); // nothing completed yet
    expect((await boss.get('/api/v1/admin/earnings?view=week')).status).toBe(400);
  });
});

describe('Step 9 — pricing, alerts', () => {
  it('setup pricing: admin saves → the website quote uses it', async () => {
    expect((await boss.put('/api/v1/admin/pricing').send({ kit: '49,000', installation: 0, travelInside: 0, travelOutside: 'x', insideArea: 'Dhaka' })).body.field).toBe('travelOutside');
    await boss.put('/api/v1/admin/pricing').send({ kit: '49,000', installation: 0, travelInside: 0, travelOutside: 2000, insideArea: 'Dhaka', note: 'Call us' });
    const q = (await nadia.get('/api/v1/pricing/quote?address=Sylhet')).body.data;
    expect(q).toMatchObject({ total: 51000, note: 'Call us' });
  });

  it('alerts: list + "seen"; settings are for super admins and checked', async () => {
    await order();
    const a = (await boss.get('/api/v1/admin/alerts')).body.data;
    expect(a.items[0]).toMatchObject({ type: 'order' });
    await boss.post('/api/v1/admin/alerts/seen');
    expect((await boss.get('/api/v1/admin/alerts')).body.data.seenAt).toBeTruthy();
    const bad = await boss.put('/api/v1/admin/alert-settings').send({ emails: ['ok@x.com', 'nope'], phones: [] });
    expect(bad.body).toMatchObject({ field: 'emails', message: 'Check the email address: {value}', details: { value: 'nope' } });
    const good = await boss.put('/api/v1/admin/alert-settings').send({ emails: ['Team@X.com'], phones: ['01712 345678'], events: { order: { email: true, sms: true } } });
    expect(good.body.data).toMatchObject({ emails: ['team@x.com'], phones: ['01712345678'], events: { order: { email: true, sms: true }, request: { email: false, sms: false } } });
    await order();
    // no SMS provider in this test run → email only (Step 10: SMS needs SMS_PROVIDER)
    expect((await boss.get('/api/v1/admin/alerts')).body.data.items[0].channels).toEqual(['email']);
    const helper = await adminAgent('helper@starlinkbd.test', 'admin');
    expect((await helper.get('/api/v1/admin/alert-settings')).status).toBe(403);
    expect((await helper.get('/api/v1/admin/alerts')).status).toBe(200);
  });
});

describe('Step 9 — admins + invites', () => {
  it('invite by email → accept → sign in; resend; cancel', async () => {
    sent.length = 0;
    const inv = await boss.post('/api/v1/admin/admins').send({ name: 'Rina', email: 'Rina@starlinkbd.test', role: 'admin' });
    expect(inv.status).toBe(201);
    expect(inv.body.data).toMatchObject({ status: 'invited', email: 'rina@starlinkbd.test' });
    expect(JSON.stringify(inv.body)).not.toMatch(/token/i);
    const link = sent[0].text.match(/https?:\/\/\S+\/test-admin-path\/invite\/(\S+)/);
    expect(link).toBeTruthy();
    const token = link[1];
    expect((await boss.post('/api/v1/admin/admins').send({ name: 'Rina', email: 'rina@starlinkbd.test' })).status).toBe(409);

    expect((await request(app).get(`/api/v1/admin/auth/invites/${token}`)).body.data).toMatchObject({ name: 'Rina', email: 'rina@starlinkbd.test' });
    expect((await request(app).post(`/api/v1/admin/auth/invites/${token}/accept`).send({ name: 'Rina Akter', password: 'short' })).body.field).toBe('password');
    expect((await request(app).post(`/api/v1/admin/auth/invites/${token}/accept`).send({ name: 'Rina Akter', password: 'Rina-pass-2026' })).status).toBe(200);
    expect((await request(app).get(`/api/v1/admin/auth/invites/${token}`)).status).toBe(404); // used up
    const rina = await adminAgent('rina@starlinkbd.test', 'admin', 'Rina-pass-2026');
    expect((await rina.get('/api/v1/admin/auth/me')).body.data.admin.name).toBe('Rina Akter');
    expect((await rina.get('/api/v1/admin/admins')).status).toBe(403); // not a super admin

    // resend creates a new link; cancelling an invite deletes it
    const inv2 = (await boss.post('/api/v1/admin/admins').send({ name: 'Joy', email: 'joy@starlinkbd.test' })).body.data;
    const firstToken = sent.at(-1).text.match(/invite\/(\S+)/)[1];
    await boss.post(`/api/v1/admin/admins/${inv2.id}/resend-invite`);
    expect((await request(app).get(`/api/v1/admin/auth/invites/${firstToken}`)).status).toBe(404);
    expect((await boss.patch(`/api/v1/admin/admins/${inv2.id}`).send({ status: 'disabled' })).status).toBe(204);
    expect(await M.Admin.exists({ email: 'joy@starlinkbd.test' })).toBeNull();
  });

  it('safety: not yourself, always one active super admin, deactivating signs out', async () => {
    const me = (await boss.get('/api/v1/admin/auth/me')).body.data.admin;
    expect((await boss.patch(`/api/v1/admin/admins/${me.id}`).send({ role: 'admin' })).body.message).toBe('You can’t change your own role or access.');
    const helper = await adminAgent('helper2@starlinkbd.test', 'admin');
    const h = await M.Admin.findOne({ email: 'helper2@starlinkbd.test' });
    expect((await boss.patch(`/api/v1/admin/admins/${h._id}`).send({ status: 'disabled' })).body.data.status).toBe('disabled');
    expect((await helper.get('/api/v1/admin/auth/me')).status).toBe(401);
    await M.Admin.updateMany({ email: mongoose.trusted({ $ne: 'boss@starlinkbd.test' }), role: 'super_admin' }, { role: 'admin' });
    const other = await M.Admin.create({ name: 'Second', email: 'second@starlinkbd.test', role: 'super_admin', status: 'disabled' });
    expect((await boss.patch(`/api/v1/admin/admins/${other._id}`).send({ role: 'admin' })).status).toBe(200); // disabled → not the last active
  });
});
