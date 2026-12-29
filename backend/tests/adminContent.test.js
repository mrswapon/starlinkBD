// Step 6: admin content API (products, categories, plans, stories, settings), uploads, activity log.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import argon2 from 'argon2';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

// fake Cloudinary account for this file (set before the app loads its config)
vi.hoisted(() => {
  Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: 'testcloud', CLOUDINARY_API_KEY: '123456', CLOUDINARY_API_SECRET: 'test-secret' });
});
const destroyed = [];
vi.mock('cloudinary', async (orig) => {
  const real = await orig();
  real.v2.uploader.destroy = async (id) => { destroyed.push(id); return { result: 'ok' }; };
  return real;
});
const sent = [];
vi.mock('../src/services/mailer.js', () => ({ sendMail: async (m) => { sent.push(m); }, verifyMail: async () => ({ ok: true }), closeMail: () => {} }));

const { createApp } = await import('../src/app.js');
const M = await import('../src/models/index.js');
const app = createApp();
let rs;
let admin; // signed-in agent (super admin)
let kits;

const img = (n, folder = 'products') => ({ url: `https://res.cloudinary.com/testcloud/image/upload/v1/starlinkbd/${folder}/pic${n}.jpg`, publicId: `starlinkbd/${folder}/pic${n}`, alt: '' });
const flush = () => new Promise((r) => setTimeout(r, 20));

async function signIn(email, role = 'super_admin') {
  await M.Admin.create({ name: role === 'super_admin' ? 'Boss' : 'Helper', email, passwordHash: await argon2.hash('Start-pass-2026'), role, status: 'active' });
  const agent = request.agent(app);
  const s1 = await agent.post('/api/v1/admin/auth/login').send({ email, password: 'Start-pass-2026' });
  const code = sent.at(-1).text.match(/\b(\d{6})\b/)[1];
  await agent.post('/api/v1/admin/auth/login/verify').send({ loginToken: s1.body.data.loginToken, code });
  return agent;
}

beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(rs.getUri('starlinkbd'));
  for (const Model of Object.values(M)) await Model.syncIndexes();
  admin = await signIn('boss@starlinkbd.test');
}, 120_000);

beforeEach(async () => {
  destroyed.length = 0;
  await Promise.all([M.Product.deleteMany({}), M.Category.deleteMany({}), M.Plan.deleteMany({}), M.Story.deleteMany({}), M.Settings.deleteMany({}), M.AuditLog.deleteMany({})]);
  kits = await M.Category.create({ name: 'Kits', slug: 'kits', sortOrder: 1 });
});

afterAll(async () => {
  await mongoose.disconnect();
  await rs?.stop();
});

const product = (extra = {}) => ({ name: 'Pro Kit', price: '52,000', stockQty: 3, categoryId: String(kits._id), status: 'published', highlights: ['Fast', ' ', 'Tough'], ...extra });

describe('Step 6 — products', () => {
  it('needs a signed-in admin', async () => {
    expect((await request(app).get('/api/v1/admin/products')).status).toBe(401);
    expect((await request(app).post('/api/v1/admin/products').send(product())).status).toBe(401);
  });

  it('checks the form like the admin page does', async () => {
    const bad = async (extra) => (await admin.post('/api/v1/admin/products').send(product(extra))).body;
    expect(await bad({ name: ' ' })).toMatchObject({ field: 'name', message: 'Enter a product name.' });
    expect(await bad({ price: '12.5' })).toMatchObject({ field: 'price' });
    expect(await bad({ stockQty: -1 })).toMatchObject({ field: 'stockQty' });
    expect(await bad({ categoryId: 'nope' })).toMatchObject({ field: 'categoryId', message: 'Choose a category.' });
    expect(await bad({ images: [{ url: 'data:image/png;base64,xx', publicId: 'x' }] })).toMatchObject({ field: 'images' });
    expect(await bad({ images: [{ url: 'https://evil.com/a.jpg', publicId: 'starlinkbd/products/a' }] })).toMatchObject({ field: 'images' });
  });

  it('create with 2 photos → on /shop with Cloudinary URLs → activity log "Created product"', async () => {
    const res = await admin.post('/api/v1/admin/products').send(product({ images: [img(1), img(2)], nameBn: 'প্রো কিট' }));
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ name: 'Pro Kit', slug: 'pro-kit', price: 52000, highlights: ['Fast', 'Tough'], category: { slug: 'kits' } });
    const shop = await request(app).get('/api/v1/products');
    expect(shop.body.data[0].images.map((i) => i.url)).toEqual([img(1).url, img(2).url]);
    const log = await M.AuditLog.findOne({ action: 'Created product' });
    expect(log).toMatchObject({ adminName: 'Boss', summary: 'Pro Kit' });
  });

  it('same URL twice is refused; drafts stay off the website', async () => {
    await admin.post('/api/v1/admin/products').send(product());
    expect((await admin.post('/api/v1/admin/products').send(product())).body).toMatchObject({ field: 'slug' });
    await admin.post('/api/v1/admin/products').send(product({ name: 'Secret', status: 'draft' }));
    expect((await request(app).get('/api/v1/products')).body.data.map((p) => p.name)).toEqual(['Pro Kit']);
    expect((await admin.get('/api/v1/admin/products')).body.data.map((p) => p.name)).toEqual(['Pro Kit', 'Secret']);
  });

  it('removing a photo deletes it from Cloudinary; deleting the product deletes the rest', async () => {
    const { body } = await admin.post('/api/v1/admin/products').send(product({ images: [img(1), img(2)] }));
    const id = body.data.id;
    const upd = await admin.put(`/api/v1/admin/products/${id}`).send(product({ images: [img(2)], price: 1000 }));
    expect(upd.body.data.price).toBe(1000);
    await flush();
    expect(destroyed).toEqual(['starlinkbd/products/pic1']);
    expect((await admin.get(`/api/v1/admin/products/${id}`)).body.data.images).toHaveLength(1);
    expect((await admin.delete(`/api/v1/admin/products/${id}`)).status).toBe(204);
    await flush();
    expect(destroyed).toEqual(['starlinkbd/products/pic1', 'starlinkbd/products/pic2']);
    expect((await admin.get(`/api/v1/admin/products/${id}`)).status).toBe(404);
    expect(await M.AuditLog.countDocuments({ action: mongoose.trusted({ $in: ['Updated product', 'Deleted product'] }) })).toBe(2);
  });
});

describe('Step 6 — categories, plans, stories', () => {
  it('categories: duplicate names, delete blocked while used, reorder', async () => {
    expect((await admin.post('/api/v1/admin/categories').send({ name: 'kits' })).body.field).toBe('name');
    const routers = (await admin.post('/api/v1/admin/categories').send({ name: 'Routers', nameBn: 'রাউটার' })).body.data;
    await admin.post('/api/v1/admin/products').send(product());
    const del = await admin.delete(`/api/v1/admin/categories/${kits._id}`);
    expect(del.status).toBe(409);
    expect(del.body.message).toBe('This category is used by 1 product. Move them to another category first.');
    await admin.post(`/api/v1/admin/categories/${routers.id}/move`).send({ dir: -1 });
    expect((await request(app).get('/api/v1/categories')).body.data.map((c) => c.slug)).toEqual(['routers', 'kits']);
    expect((await admin.delete(`/api/v1/admin/categories/${routers.id}`)).status).toBe(204);
  });

  it('plans: price optional ("Contact us"), money checks, reorder', async () => {
    expect((await admin.post('/api/v1/admin/plans').send({ title: '' })).body.field).toBe('title');
    expect((await admin.post('/api/v1/admin/plans').send({ title: 'X', kitMonthly: 'abc' })).body.field).toBe('kitMonthly');
    const home = (await admin.post('/api/v1/admin/plans').send({ title: 'Home', price: '4500', hardwareUpfront: '' })).body.data;
    const fixed = (await admin.post('/api/v1/admin/plans').send({ title: 'Fixed site', price: '', ctaType: 'quote' })).body.data;
    expect(home).toMatchObject({ price: 4500, hardwareUpfront: 0, billingPeriod: 'month' });
    expect(fixed.price).toBeNull();
    await admin.post(`/api/v1/admin/plans/${fixed.id}/move`).send({ dir: -1 });
    expect((await request(app).get('/api/v1/plans')).body.data.map((p) => p.title)).toEqual(['Fixed site', 'Home']);
  });

  it('stories: safe links only, photos from Cloudinary, automatic background', async () => {
    expect((await admin.post('/api/v1/admin/stories').send({ title: 'A', link: 'javascript:alert(1)' })).body.field).toBe('link');
    expect((await admin.post('/api/v1/admin/stories').send({ title: 'A', link: '//evil.com' })).body.field).toBe('link');
    expect((await admin.post('/api/v1/admin/stories').send({ title: 'A', images: [img(1, 'products')] })).body.field).toBe('images');
    const s = (await admin.post('/api/v1/admin/stories').send({ title: 'Tea garden', link: '/shop', images: [img(5, 'stories')] })).body.data;
    expect(s.bg).toMatch(/gradient/);
    expect((await request(app).get('/api/v1/stories')).body.data[0].images[0].url).toBe(img(5, 'stories').url);
  });
});

describe('Step 6 — settings, uploads, activity log', () => {
  const settings = (extra = {}) => ({ heroTitle: 'Home', anywhereTitle: 'Wherever you are', plansTitle: 'Plans', storiesTitle: 'Stories', contactTitle: 'Contact', shopTitle: 'Shop', shippingFee: '2,800', deliveryDays: 5, faqs: [{ q: 'Q?', a: 'A.' }], bn: { heroTitle: 'বাড়িতে', faqs: [] }, ...extra });

  it('settings: same checks as the form; the website sees the change', async () => {
    expect((await admin.put('/api/v1/admin/settings').send(settings({ heroTitle: '' }))).body.field).toBe('heroTitle');
    expect((await admin.put('/api/v1/admin/settings').send(settings({ deliveryDays: 99 }))).body.field).toBe('deliveryDays');
    expect((await admin.put('/api/v1/admin/settings').send(settings({ faqs: [{ q: 'only a question' }] }))).body.field).toBe('faqs');
    expect((await admin.put('/api/v1/admin/settings').send(settings({ heroQuestions: [1, 2, 3, 4].map((n) => ({ q: `q${n}`, a: 'a' })) }))).body.field).toBe('heroQuestions');
    const ok = await admin.put('/api/v1/admin/settings').send(settings({ heroHeadline: 'Internet everywhere' }));
    expect(ok.status).toBe(200);
    expect(ok.body.data.shippingFee).toBe(2800);
    const pub = (await request(app).get('/api/v1/settings/public')).body.data;
    expect(pub).toMatchObject({ heroHeadline: 'Internet everywhere', bn: { heroTitle: 'বাড়িতে' } });
  });

  it('upload signature: only our folders and image formats', async () => {
    const res = await admin.post('/api/v1/admin/uploads/sign').send({ folder: 'products' });
    expect(res.body.data).toMatchObject({ folder: 'starlinkbd/products', allowed_formats: 'jpg,png,webp', apiKey: '123456', cloudName: 'testcloud' });
    expect(res.body.data.signature).toMatch(/^[a-f0-9]{40}$/);
    expect(res.body.data).not.toHaveProperty('apiSecret');
    expect((await admin.post('/api/v1/admin/uploads/sign').send({ folder: '../secrets' })).status).toBe(400);
  });

  it('activity log: super admins only, newest first', async () => {
    await admin.post('/api/v1/admin/plans').send({ title: 'Home' });
    const logs = (await admin.get('/api/v1/admin/audit-logs?limit=5')).body.data;
    expect(logs[0]).toMatchObject({ actor: 'Boss', action: 'Created plan', target: 'Home' });
    const helper = await signIn('helper@starlinkbd.test', 'admin');
    expect((await helper.get('/api/v1/admin/audit-logs')).status).toBe(403);
    expect((await helper.get('/api/v1/admin/products')).status).toBe(200); // content is for every admin
  });
});
