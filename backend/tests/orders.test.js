// Step 8: orders (transaction + stock), My orders, support form, setup price + price checks.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import argon2 from 'argon2';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

vi.mock('../src/services/mailer.js', () => ({ sendMail: async () => {}, verifyMail: async () => ({ ok: true }), closeMail: () => {} }));

const { createApp } = await import('../src/app.js');
const M = await import('../src/models/index.js');
const app = createApp();
let rs;
let nadia; // signed-in agent
let kit;
let plan;

const contact = { email: 'nadia@example.com', firstName: 'Nadia', lastName: 'Islam', phone: '01712 345678' };
const address = { line1: 'House 7, Road 3', city: 'Dhaka', district: 'Dhaka', postcode: '1212' };
const shopOrder = (cart, extra = {}) => ({ kind: 'shop', cart, contact, address, ...extra });

async function customerAgent(email) {
  await M.Customer.create({ name: email.split('@')[0], email, phone: '', passwordHash: await argon2.hash('river-tea-77'), emailVerified: true });
  const agent = request.agent(app);
  const res = await agent.post('/api/v1/auth/login').send({ email, password: 'river-tea-77' });
  expect(res.status).toBe(200);
  return agent;
}

beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(rs.getUri('starlinkbd'));
  for (const Model of Object.values(M)) await Model.syncIndexes();
  nadia = await customerAgent('nadia@example.com');
}, 120_000);

beforeEach(async () => {
  await Promise.all([M.Product.deleteMany({}), M.Category.deleteMany({}), M.Plan.deleteMany({}), M.Order.deleteMany({}), M.Counter.deleteMany({}), M.Settings.deleteMany({}), M.Alert.deleteMany({}), M.Notification.deleteMany({}), M.SupportRequest.deleteMany({}), M.PriceCheck.deleteMany({}), M.Pricing.deleteMany({})]);
  const cat = await M.Category.create({ name: 'Kits', slug: 'kits' });
  kit = await M.Product.create({ name: 'Standard Kit', slug: 'standard-kit', category: cat._id, price: 52000, stockQty: 3, status: 'published' });
  await M.Product.create({ name: 'Secret', slug: 'secret', category: cat._id, price: 1, stockQty: 5, status: 'draft' });
  plan = await M.Plan.create({ title: 'Business', price: 9900, hardwareUpfront: 45000, kitMonthly: 500 });
  await M.Settings.create({ _id: 'site', shippingFee: 2800 });
  await M.Pricing.create({ _id: 'pricing', kit: 47500, installation: 3500, travelInside: 0, travelOutside: 1500, insideArea: 'Dhaka', insideAreaBn: 'ঢাকা' });
});

afterAll(async () => {
  await mongoose.disconnect();
  await rs?.stop();
});

describe('Step 8 — placing orders', () => {
  it('guests must sign in', async () => {
    const res = await request(app).post('/api/v1/orders').send(shopOrder([{ slug: 'standard-kit', qty: 1 }]));
    expect(res.status).toBe(401);
  });

  it('shop order: prices + delivery fee from the database, stock goes down, SB-1001', async () => {
    const res = await nadia.post('/api/v1/orders').send(shopOrder([{ slug: 'standard-kit', qty: 2, price: 1 }], { total: 5 }));
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ orderNo: 'SB-1001', total: 2 * 52000 + 2800 });
    expect(res.body.data.order).toMatchObject({ subtotal: 104000, deliveryFee: 2800, status: 'pending', items: [{ name: 'Standard Kit', price: 52000, qty: 2 }] });
    expect((await M.Product.findById(kit._id)).stockQty).toBe(1);
    expect(await M.Alert.countDocuments({ type: 'order' })).toBe(1);
    expect(await M.Notification.countDocuments({ status: 'pending' })).toBe(1);
  });

  it('not enough stock → clear message, nothing changes (transaction rolled back)', async () => {
    const res = await nadia.post('/api/v1/orders').send(shopOrder([{ slug: 'standard-kit', qty: 1 }, { slug: 'standard-kit', qty: 5 }]));
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'OUT_OF_STOCK' });
    expect(res.body.message).toMatch(/left in stock\. Please update your cart\./);
    expect((await M.Product.findById(kit._id)).stockQty).toBe(3); // the first line was undone too
    expect(await M.Order.countDocuments()).toBe(0);
    expect((await nadia.post('/api/v1/orders').send(shopOrder([{ slug: 'standard-kit', qty: 1 }]))).body.data.orderNo).toBe('SB-1001'); // number not used up
  });

  it('two orders at the same time can’t sell the last item twice', async () => {
    await M.Product.updateOne({ _id: kit._id }, { stockQty: 1 });
    const other = await customerAgent(`rafiq${Date.now()}@example.com`);
    const [a, b] = await Promise.all([
      nadia.post('/api/v1/orders').send(shopOrder([{ slug: 'standard-kit', qty: 1 }])),
      other.post('/api/v1/orders').send(shopOrder([{ slug: 'standard-kit', qty: 1 }])),
    ]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
    expect((await M.Product.findById(kit._id)).stockQty).toBe(0);
    expect(await M.Order.countDocuments()).toBe(1);
  });

  it('drafts, missing items and empty carts are refused', async () => {
    expect((await nadia.post('/api/v1/orders').send(shopOrder([{ slug: 'secret', qty: 1 }]))).body.message).toBe('An item in your cart is no longer available. Please check your cart.');
    expect((await nadia.post('/api/v1/orders').send(shopOrder([]))).body.message).toBe('Your cart is empty.');
    expect((await nadia.post('/api/v1/orders').send(shopOrder([{ slug: 'standard-kit', qty: 1 }], { address: { line1: '', city: '', district: '' } }))).body.message).toBe('Please complete your shipping address.');
  });

  it('plan order: kit price + monthly fees from the plan', async () => {
    const res = await nadia.post('/api/v1/orders').send({ kind: 'plan', planId: String(plan._id), service: 'home', contact, address });
    expect(res.status).toBe(201);
    expect(res.body.data.order).toMatchObject({
      kind: 'plan', service: 'home', subtotal: 45000, total: 47800,
      items: [{ name: 'Business — Starlink kit', price: 45000, qty: 1 }],
      monthly: { plan: 'Business', service: 9900, kit: 500, period: 'month' },
    });
    expect((await nadia.post('/api/v1/orders').send({ kind: 'plan', planId: 'nope', contact, address })).body.message).toBe('This plan is no longer available. Please choose another one.');
  });
});

describe('Step 8 — My orders', () => {
  it('lists only my orders; details by id or order number; no internal notes', async () => {
    const placed = (await nadia.post('/api/v1/orders').send(shopOrder([{ slug: 'standard-kit', qty: 1 }]))).body.data.order;
    await M.Order.updateOne({ _id: placed.id }, { $push: { notes: { text: 'VIP — call after 5pm', by: 'Boss' } } });
    const mine = (await nadia.get('/api/v1/orders/mine')).body.data;
    expect(mine.map((o) => o.orderNo)).toEqual(['SB-1001']);
    const byId = (await nadia.get(`/api/v1/orders/mine/${placed.id}`)).body.data;
    expect(byId.address).toContain('House 7, Road 3');
    expect(JSON.stringify(byId)).not.toMatch(/VIP|notes|Boss/);
    expect((await nadia.get('/api/v1/orders/mine/SB-1001')).body.data.id).toBe(placed.id);

    const stranger = await customerAgent(`stranger${Date.now()}@example.com`);
    expect((await stranger.get('/api/v1/orders/mine')).body.data).toEqual([]);
    expect((await stranger.get(`/api/v1/orders/mine/${placed.id}`)).status).toBe(404);
    expect((await request(app).get('/api/v1/orders/mine')).status).toBe(401);
  });
});

describe('Step 8 — support form, setup price, price checks', () => {
  it('support request: checks, honeypot, alert; guests allowed', async () => {
    expect((await request(app).post('/api/v1/support-requests').send({ name: '', phone: '017', location: 'x' })).body.field).toBe('name');
    expect((await request(app).post('/api/v1/support-requests').send({ name: 'Karim', phone: '017', location: 'x' })).body.field).toBe('phone');
    const bot = await request(app).post('/api/v1/support-requests').send({ name: 'Bot', phone: '01712345678', location: 'x', website: 'http://spam' });
    expect(bot.status).toBe(201);
    expect(await M.SupportRequest.countDocuments()).toBe(0);
    const ok = await request(app).post('/api/v1/support-requests').send({ name: 'Karim', phone: '01811 223344', location: 'Chattogram', message: 'Need it for a farm' });
    expect(ok.status).toBe(201);
    expect(await M.SupportRequest.findOne()).toMatchObject({ name: 'Karim', phone: '01811223344', status: 'new' });
    expect(await M.Alert.countDocuments({ type: 'request' })).toBe(1);
  });

  it('setup price comes from the pricing in the database (inside / outside the main area)', async () => {
    expect((await request(app).get('/api/v1/pricing/quote?address=Gulshan, Dhaka')).status).toBe(401);
    const dhaka = (await nadia.get('/api/v1/pricing/quote?address=House 12, Gulshan, Dhaka')).body.data;
    const sylhet = (await nadia.get('/api/v1/pricing/quote?address=Zindabazar, Sylhet')).body.data;
    expect(dhaka).toMatchObject({ inside: true, total: 51000 });
    expect(sylhet).toMatchObject({ inside: false, total: 52500 });
    expect((await nadia.get('/api/v1/pricing/quote?address=ঢাকা')).body.data.inside).toBe(true);
  });

  it('price check: saved once per address per day, with an alert; price worked out by the server', async () => {
    const first = await nadia.post('/api/v1/price-checks').send({ address: 'Zindabazar, Sylhet' });
    expect(first.body.data).toMatchObject({ created: true, lead: { address: 'Zindabazar, Sylhet', total: 52500, status: 'new' } });
    const again = await nadia.post('/api/v1/price-checks').send({ address: 'zindabazar, sylhet' });
    expect(again.body.data.created).toBe(false);
    expect(await M.PriceCheck.countDocuments()).toBe(1);
    expect(await M.Alert.countDocuments({ type: 'priceCheck' })).toBe(1);
    expect((await nadia.post('/api/v1/price-checks').send({ address: 'Zindabazar, Sylhet', total: 1 })).status).toBe(400); // only the address is accepted
  });
});
