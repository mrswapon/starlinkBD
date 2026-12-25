// Services: admin CRUD (one photo only), public list, ordering a service, earnings by service.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import argon2 from 'argon2';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

// fake Cloudinary account for this file (set before the app loads its config)
vi.hoisted(() => {
  Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: 'testcloud', CLOUDINARY_API_KEY: '123456', CLOUDINARY_API_SECRET: 'test-secret' });
});
vi.mock('cloudinary', async (orig) => {
  const real = await orig();
  real.v2.uploader.destroy = async () => ({ result: 'ok' });
  return real;
});
const sent = [];
vi.mock('../src/services/mailer.js', () => ({ sendMail: async (m) => { sent.push(m); }, verifyMail: async () => ({ ok: true }), closeMail: () => {} }));

const { createApp } = await import('../src/app.js');
const M = await import('../src/models/index.js');
const app = createApp();
let rs;
let admin;
let nadia;

const img = (n) => ({ url: `https://res.cloudinary.com/testcloud/image/upload/v1/starlinkbd/services/pic${n}.jpg`, publicId: `starlinkbd/services/pic${n}`, alt: '' });
const contact = { email: 'nadia@example.com', firstName: 'Nadia', lastName: 'Islam', phone: '01712 345678' };
const address = { line1: 'House 7, Road 3', city: 'Dhaka', district: 'Dhaka', postcode: '1212' };
const serviceOrder = (serviceId) => ({ kind: 'service', serviceId, contact, address });

beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(rs.getUri('starlinkbd'));
  for (const Model of Object.values(M)) await Model.syncIndexes();

  await M.Admin.create({ name: 'Boss', email: 'boss@example.com', passwordHash: await argon2.hash('Start-pass-2026'), role: 'super_admin', status: 'active' });
  admin = request.agent(app);
  const s1 = await admin.post('/api/v1/admin/auth/login').send({ email: 'boss@example.com', password: 'Start-pass-2026' });
  const code = sent.at(-1).text.match(/\b(\d{6})\b/)[1];
  await admin.post('/api/v1/admin/auth/login/verify').send({ loginToken: s1.body.data.loginToken, code });

  await M.Customer.create({ name: 'Nadia', email: 'nadia@example.com', phone: '', passwordHash: await argon2.hash('river-tea-77'), emailVerified: true });
  nadia = request.agent(app);
  expect((await nadia.post('/api/v1/auth/login').send({ email: 'nadia@example.com', password: 'river-tea-77' })).status).toBe(200);
}, 120_000);

beforeEach(async () => {
  await Promise.all([M.Service.deleteMany({}), M.Order.deleteMany({}), M.Counter.deleteMany({}), M.Alert.deleteMany({}), M.Notification.deleteMany({})]);
  await M.Settings.deleteMany({});
  await M.Settings.create({ _id: 'site', shippingFee: 2800 });
});

afterAll(async () => {
  await mongoose.disconnect();
  await rs?.stop();
});

describe('services — admin', () => {
  it('needs an admin session', async () => {
    expect((await request(app).get('/api/v1/admin/services')).status).toBe(401);
    expect((await request(app).post('/api/v1/admin/services').send({ name: 'X', price: 1 })).status).toBe(401);
  });

  it('creates a service with a name, price and one photo', async () => {
    const res = await admin.post('/api/v1/admin/services').send({ name: 'Instant Starlink Setup', price: '5,000', images: [img(1)] });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ name: 'Instant Starlink Setup', price: 5000, status: 'published' });
    expect(res.body.data.images).toHaveLength(1);
  });

  it('rejects a missing name, a bad price and more than one photo', async () => {
    const noName = await admin.post('/api/v1/admin/services').send({ name: ' ', price: 100 });
    expect(noName.status).toBe(400);
    const badPrice = await admin.post('/api/v1/admin/services').send({ name: 'A', price: '12.5' });
    expect(badPrice.status).toBe(400);
    const two = await admin.post('/api/v1/admin/services').send({ name: 'A', price: 100, images: [img(1), img(2)] });
    expect(two.status).toBe(400);
    expect(await M.Service.countDocuments()).toBe(0);
  });

  it('only accepts photos from the services folder', async () => {
    const wrong = { url: 'https://res.cloudinary.com/testcloud/image/upload/v1/starlinkbd/products/p.jpg', publicId: 'starlinkbd/products/p', alt: '' };
    expect((await admin.post('/api/v1/admin/services').send({ name: 'A', price: 100, images: [wrong] })).status).toBe(400);
  });

  it('updates, hides, reorders and deletes', async () => {
    const a = (await admin.post('/api/v1/admin/services').send({ name: 'A', price: 100 })).body.data;
    const b = (await admin.post('/api/v1/admin/services').send({ name: 'B', price: 200 })).body.data;
    expect((await admin.put(`/api/v1/admin/services/${a.id}`).send({ name: 'A2', price: 150, status: 'draft' })).body.data).toMatchObject({ name: 'A2', price: 150, status: 'draft' });
    await admin.post(`/api/v1/admin/services/${b.id}/move`).send({ dir: -1 });
    expect((await admin.get('/api/v1/admin/services')).body.data.map((s) => s.name)).toEqual(['B', 'A2']);
    expect((await admin.delete(`/api/v1/admin/services/${a.id}`)).status).toBe(204);
    expect(await M.Service.countDocuments()).toBe(1);
  });
});

describe('services — website', () => {
  it('lists published services only, no sign-in needed', async () => {
    await M.Service.create([{ name: 'Live', price: 100, status: 'published', sortOrder: 1 }, { name: 'Hidden', price: 100, status: 'draft', sortOrder: 2 }]);
    const res = await request(app).get('/api/v1/services');
    expect(res.status).toBe(200);
    expect(res.body.data.map((s) => s.name)).toEqual(['Live']);
  });
});

describe('services — ordering', () => {
  it('guests must sign in', async () => {
    const svc = await M.Service.create({ name: 'Setup', price: 5000 });
    expect((await request(app).post('/api/v1/orders').send(serviceOrder(String(svc._id)))).status).toBe(401);
  });

  it('creates a pending service order: price from the database, no shipping fee', async () => {
    const svc = await M.Service.create({ name: 'Instant Starlink Setup', price: 5000 });
    const res = await nadia.post('/api/v1/orders').send({ ...serviceOrder(String(svc._id)), total: 1, items: [{ price: 1 }] });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ orderNo: 'SB-1001', total: 5000 });
    expect(res.body.data.order).toMatchObject({ kind: 'service', status: 'pending', subtotal: 5000, deliveryFee: 0, total: 5000 });
    expect(res.body.data.order.items).toEqual([expect.objectContaining({ name: 'Instant Starlink Setup', price: 5000, qty: 1 })]);
    const mine = await nadia.get('/api/v1/orders/mine');
    expect(mine.body.data).toHaveLength(1);
  });

  it('refuses hidden, deleted or unknown services', async () => {
    const draft = await M.Service.create({ name: 'Hidden', price: 100, status: 'draft' });
    expect((await nadia.post('/api/v1/orders').send(serviceOrder(String(draft._id)))).status).toBe(400);
    expect((await nadia.post('/api/v1/orders').send(serviceOrder('64b64b64b64b64b64b64b64b'))).status).toBe(400);
    expect((await nadia.post('/api/v1/orders').send(serviceOrder('nope'))).status).toBe(400);
    expect(await M.Order.countDocuments()).toBe(0);
  });

  it('the price is a snapshot: changing it later does not change the order', async () => {
    const svc = await M.Service.create({ name: 'Setup', price: 5000 });
    const id = (await nadia.post('/api/v1/orders').send(serviceOrder(String(svc._id)))).body.data.order.id;
    await admin.put(`/api/v1/admin/services/${svc._id}`).send({ name: 'Setup', price: 9000 });
    expect((await nadia.get(`/api/v1/orders/mine/${id}`)).body.data.total).toBe(5000);
  });

  it('the admin sees and handles it like any order, and earnings count it as a service', async () => {
    const svc = await M.Service.create({ name: 'Setup', price: 5000 });
    const order = (await nadia.post('/api/v1/orders').send(serviceOrder(String(svc._id)))).body.data.order;
    expect((await admin.get('/api/v1/admin/orders')).body.data[0]).toMatchObject({ orderNo: 'SB-1001', kind: 'service' });
    expect((await admin.patch(`/api/v1/admin/orders/${order.id}/status`).send({ status: 'confirmed' })).status).toBe(200);

    const e = (await admin.get('/api/v1/admin/earnings?view=day')).body.data;
    expect(e.totals).toMatchObject({ revenue: 5000, orders: 1, service: 5000, shop: 0, plan: 0 });
    const only = (await admin.get('/api/v1/admin/earnings?view=day&kind=service')).body.data;
    expect(only.totals.revenue).toBe(5000);
    expect((await admin.get('/api/v1/admin/earnings?view=day&kind=shop')).body.data.totals.revenue).toBe(0);
  });
});

describe('plans — one photo on the card', () => {
  const planImg = (n) => ({ url: `https://res.cloudinary.com/testcloud/image/upload/v1/starlinkbd/plans/pic${n}.jpg`, publicId: `starlinkbd/plans/pic${n}`, alt: '' });

  it('saves one photo, shows it on the public plan, refuses two or one from another folder', async () => {
    await M.Plan.deleteMany({});
    const ok = await admin.post('/api/v1/admin/plans').send({ title: 'Home', price: 4500, images: [planImg(1)] });
    expect(ok.status).toBe(201);
    expect(ok.body.data.images).toHaveLength(1);
    const pub = (await request(app).get('/api/v1/plans')).body.data;
    expect(pub[0].images[0].url).toContain('/plans/pic1');

    expect((await admin.post('/api/v1/admin/plans').send({ title: 'Two', price: 1, images: [planImg(1), planImg(2)] })).status).toBe(400);
    const wrong = { url: 'https://res.cloudinary.com/testcloud/image/upload/v1/starlinkbd/products/p.jpg', publicId: 'starlinkbd/products/p', alt: '' };
    expect((await admin.post('/api/v1/admin/plans').send({ title: 'Wrong', price: 1, images: [wrong] })).status).toBe(400);
  });

  it('a plan without a photo still saves (the website shows a placeholder)', async () => {
    await M.Plan.deleteMany({});
    const res = await admin.post('/api/v1/admin/plans').send({ title: 'Business', price: 9900 });
    expect(res.status).toBe(201);
    expect(res.body.data.images).toEqual([]);
  });
});
