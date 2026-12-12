// Step 10: order emails to customers + team alerts by email / SMS, sent after the save,
// retried, and recorded on the alert / notification. (Fake SMS gateway + fake mailer.)
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import argon2 from 'argon2';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

vi.hoisted(() => {
  Object.assign(process.env, { SMS_PROVIDER: 'bulksmsbd', SMS_API_KEY: 'test-key', SMS_SENDER_ID: '8809600000000', CUSTOMER_SMS: 'true' });
});

const sent = [];
let failEmailsTo = null;
vi.mock('../src/services/mailer.js', () => ({
  sendMail: async (m) => {
    if (failEmailsTo && m.to === failEmailsTo) throw new Error('SMTP down');
    sent.push(m);
  },
  verifyMail: async () => ({ ok: true }),
  closeMail: () => {},
}));

// fake BulkSMSBD gateway (the SMS adapter uses global fetch); other requests go through
const sms = [];
let gatewayDown = false;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  const u = new URL(String(url));
  if (u.hostname === 'bulksmsbd.net') {
    if (gatewayDown) return new Response(JSON.stringify({ response_code: 1007, error_message: 'Balance insufficient' }), { status: 200 });
    sms.push({ number: u.searchParams.get('number'), message: u.searchParams.get('message'), senderid: u.searchParams.get('senderid') });
    return new Response(JSON.stringify({ response_code: 202, message_id: 'm1' }), { status: 200 });
  }
  return realFetch(url, opts);
};

const { createApp } = await import('../src/app.js');
const M = await import('../src/models/index.js');
const { idle } = await import('../src/services/delivery.js');
const app = createApp();
let rs;
let boss;
let nadia;
const contact = { email: 'nadia@example.com', firstName: 'Nadia', lastName: 'Islam', phone: '01712345678' };
const address = { line1: 'House 7', city: 'Sylhet', district: 'Sylhet' };
const placeOrder = async () => (await nadia.post('/api/v1/orders').send({ kind: 'shop', cart: [{ slug: 'standard-kit', qty: 1 }], contact, address })).body.data.order;
const mailsTo = (to) => sent.filter((m) => m.to === to);

beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(rs.getUri('starlinkbd'));
  for (const Model of Object.values(M)) await Model.syncIndexes();
  await M.Admin.create({ name: 'Boss', email: 'boss@starlinkbd.test', passwordHash: await argon2.hash('Start-pass-2026'), role: 'super_admin', status: 'active' });
  boss = request.agent(app);
  const s1 = await boss.post('/api/v1/admin/auth/login').send({ email: 'boss@starlinkbd.test', password: 'Start-pass-2026' });
  await boss.post('/api/v1/admin/auth/login/verify').send({ loginToken: s1.body.data.loginToken, code: sent.at(-1).text.match(/\b(\d{6})\b/)[1] });
  await M.Customer.create({ name: 'Nadia Islam', email: 'nadia@example.com', phone: '01712345678', passwordHash: await argon2.hash('river-tea-77'), emailVerified: true });
  nadia = request.agent(app);
  await nadia.post('/api/v1/auth/login').send({ email: 'nadia@example.com', password: 'river-tea-77' });
  await M.Settings.create({ _id: 'site', phone: '+880 1711 000000', shippingFee: 2800 });
  await boss.put('/api/v1/admin/alert-settings').send({ emails: ['sales@starlinkbd.test'], phones: ['01811223344'], events: { order: { email: true, sms: true }, request: { email: true, sms: false }, priceCheck: { email: false, sms: false } } });
}, 120_000);

beforeEach(async () => {
  await idle();
  sent.length = 0;
  sms.length = 0;
  failEmailsTo = null;
  gatewayDown = false;
  await Promise.all([M.Product.deleteMany({}), M.Category.deleteMany({}), M.Order.deleteMany({}), M.Alert.deleteMany({}), M.Notification.deleteMany({})]);
  const cat = await M.Category.create({ name: 'Kits', slug: 'kits' });
  await M.Product.create({ name: 'Standard Kit', slug: 'standard-kit', category: cat._id, price: 52000, stockQty: 5, status: 'published' });
});

afterAll(async () => {
  await idle();
  globalThis.fetch = realFetch;
  await mongoose.disconnect();
  await rs?.stop();
});

describe('Step 10 — new order', () => {
  it('customer gets "We received your order"; the team gets an email + SMS; the alert says "sent"', async () => {
    const order = await placeOrder();
    await idle();

    const [customerMail] = mailsTo('nadia@example.com');
    expect(customerMail.subject).toBe(`We received your order ${order.orderNo}`);
    expect(customerMail.text).toContain('Standard Kit × 1');
    expect(customerMail.text).toContain('৳ 54,800');
    expect(customerMail.text).toContain(`/orders/${order.id}`);
    expect(customerMail.text).toContain('+880 1711 000000');
    expect(customerMail.text).not.toContain('test-admin-path'); // customers never get the admin link

    const [teamMail] = mailsTo('sales@starlinkbd.test');
    expect(teamMail.subject).toMatch(new RegExp(`New order: ${order.orderNo}`));
    expect(teamMail.text).toContain(`/test-admin-path/orders/${order.id}`);
    expect(sms).toEqual([expect.objectContaining({ number: '8801811223344', senderid: '8809600000000' })]);
    expect(sms[0].message).toMatch(/StarlinkBD: New order — SB-\d+ · Nadia Islam/);
    expect(sms[0].message).not.toMatch(/http/);

    const alerts = (await boss.get('/api/v1/admin/alerts')).body.data.items;
    expect(alerts[0].deliveries).toEqual([
      { channel: 'email', status: 'sent', error: '' },
      { channel: 'sms', status: 'sent', error: '' },
    ]);
    const n = await M.Notification.findOne({ order: order.id, status: 'pending' });
    expect(n.deliveries.map((d) => [d.channel, d.status])).toEqual([['email', 'sent']]); // no customer SMS for "received"
  });

  it('a failing email is retried, then recorded as failed — the order itself is fine', async () => {
    failEmailsTo = 'sales@starlinkbd.test';
    gatewayDown = true;
    const res = await nadia.post('/api/v1/orders').send({ kind: 'shop', cart: [{ slug: 'standard-kit', qty: 1 }], contact, address });
    expect(res.status).toBe(201);
    await idle();
    const [alert] = (await boss.get('/api/v1/admin/alerts')).body.data.items;
    expect(alert.deliveries).toEqual([
      { channel: 'email', status: 'failed', error: 'SMTP down' },
      { channel: 'sms', status: 'failed', error: 'bulksmsbd: Balance insufficient' },
    ]);
    expect(mailsTo('nadia@example.com')).toHaveLength(1); // the customer still got theirs
  });
});

describe('Step 10 — status changes', () => {
  it('confirmed / completed / cancelled emails; SMS for confirmed + cancelled (CUSTOMER_SMS)', async () => {
    const a = await placeOrder();
    const b = await placeOrder();
    await idle();
    sent.length = 0;
    sms.length = 0;
    await boss.patch(`/api/v1/admin/orders/${a.id}/status`).send({ status: 'confirmed' });
    await boss.patch(`/api/v1/admin/orders/${a.id}/status`).send({ status: 'completed' });
    await boss.patch(`/api/v1/admin/orders/${b.id}/status`).send({ status: 'cancelled', reason: 'Product out of stock' });
    await idle();
    const subjects = mailsTo('nadia@example.com').map((m) => m.subject);
    expect(subjects).toEqual([`Your order ${a.orderNo} is confirmed`, `Your order ${a.orderNo} is complete`, `Your order ${b.orderNo} was cancelled`]);
    expect(mailsTo('nadia@example.com')[2].text).toContain('Reason: Product out of stock');
    expect(sms.map((s) => s.message)).toEqual([
      `StarlinkBD: Your order ${a.orderNo} is confirmed. We'll call you about delivery.`,
      `StarlinkBD: Your order ${b.orderNo} was cancelled. Reason: Product out of stock`,
    ]);
    expect(sms.every((s) => s.number === '8801712345678')).toBe(true);
  });
});

describe('Step 10 — requests follow the alert settings', () => {
  it('support request: email but no SMS (SMS off for requests); price check: nothing (both off)', async () => {
    await request(app).post('/api/v1/support-requests').send({ name: 'Karim', phone: '01811223344', location: 'Sylhet' });
    await nadia.post('/api/v1/price-checks').send({ address: 'Zindabazar, Sylhet' });
    await idle();
    expect(mailsTo('sales@starlinkbd.test').map((m) => m.subject)).toEqual(['New support request: Karim']);
    expect(sms).toHaveLength(0);
    const types = (await boss.get('/api/v1/admin/alerts')).body.data.items.map((x) => [x.type, x.channels]);
    expect(types).toEqual([['priceCheck', []], ['request', ['email']]]);
    const settings = (await boss.get('/api/v1/admin/alert-settings')).body.data;
    expect(settings).toMatchObject({ smsEnabled: true });
  });
});
