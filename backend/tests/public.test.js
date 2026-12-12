// Step 4: public content API (published only, both languages, safe query params).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import * as M from '../src/models/index.js';

let rs;
const app = createApp();

beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(rs.getUri('starlinkbd'));
  const kits = await M.Category.create({ name: 'Kits', nameBn: 'কিট', slug: 'kits', sortOrder: 1 });
  const routers = await M.Category.create({ name: 'Routers', slug: 'routers', sortOrder: 2 });
  await M.Product.create([
    { name: 'Standard Kit', nameBn: 'স্ট্যান্ডার্ড কিট', slug: 'standard-kit', category: kits._id, price: 52000, stockQty: 3, status: 'published', featured: true, sortOrder: 1 },
    { name: 'Mini Kit', slug: 'mini-kit', category: kits._id, price: 38000, stockQty: 0, status: 'published', sortOrder: 2 },
    { name: 'Mesh Router', slug: 'mesh-router', category: routers._id, price: 14500, stockQty: 5, status: 'published', sortOrder: 3 },
    { name: 'Secret Draft', slug: 'secret-draft', category: kits._id, price: 1, status: 'draft', sortOrder: 4 },
  ]);
  await M.Plan.create([
    { title: 'Home', titleBn: 'হোম', price: 4500, sortOrder: 2 },
    { title: 'Business', price: 9900, sortOrder: 1 },
    { title: 'Hidden', price: 1, status: 'draft' },
  ]);
  await M.Story.create([{ title: 'Tea garden', sortOrder: 1 }, { title: 'Draft story', status: 'draft' }]);
  await M.Settings.create({ _id: 'site', heroHeadline: 'Fast, affordable internet', shippingFee: 2800, bn: { heroHeadline: 'দ্রুত, সাশ্রয়ী ইন্টারনেট' } });
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  await rs?.stop();
});

describe('Step 4 — public content API', () => {
  it('GET /categories — sorted, with Bangla names', async () => {
    const res = await request(app).get('/api/v1/categories');
    expect(res.status).toBe(200);
    expect(res.body.data.map((c) => c.slug)).toEqual(['kits', 'routers']);
    expect(res.body.data[0]).toMatchObject({ name: 'Kits', nameBn: 'কিট' });
    expect(res.body.data[0].id).toBeTruthy();
    expect(res.body.data[0]._id).toBeUndefined();
  });

  it('GET /products — published only, with category, categoryId and inStock', async () => {
    const res = await request(app).get('/api/v1/products');
    const slugs = res.body.data.map((p) => p.slug);
    expect(slugs).toEqual(['standard-kit', 'mini-kit', 'mesh-router']);
    expect(slugs).not.toContain('secret-draft');
    const kit = res.body.data[0];
    expect(kit).toMatchObject({ nameBn: 'স্ট্যান্ডার্ড কিট', price: 52000, inStock: true, category: { slug: 'kits', nameBn: 'কিট' } });
    expect(kit.categoryId).toBe(kit.category.id);
    expect(res.body.data[1].inStock).toBe(false);
  });

  it('GET /products filters: category, featured, slugs (cart)', async () => {
    expect((await request(app).get('/api/v1/products?category=routers')).body.data.map((p) => p.slug)).toEqual(['mesh-router']);
    expect((await request(app).get('/api/v1/products?featured=true')).body.data.map((p) => p.slug)).toEqual(['standard-kit']);
    const cart = await request(app).get('/api/v1/products?slugs=mesh-router,standard-kit,secret-draft,gone');
    expect(cart.body.data.map((p) => p.slug).sort()).toEqual(['mesh-router', 'standard-kit']);
    expect((await request(app).get('/api/v1/products?category=nope')).body.data).toEqual([]);
  });

  it('rejects bad or unknown query params', async () => {
    expect((await request(app).get('/api/v1/products?slugs=a$b')).status).toBe(400);
    expect((await request(app).get('/api/v1/products?sort=price')).status).toBe(400);
    expect((await request(app).get('/api/v1/products?featured=yes')).status).toBe(400);
  });

  it('GET /products/:slug — 404 for drafts and unknown slugs', async () => {
    expect((await request(app).get('/api/v1/products/standard-kit')).body.data.name).toBe('Standard Kit');
    const draft = await request(app).get('/api/v1/products/secret-draft');
    expect(draft.status).toBe(404);
    expect(draft.body.code).toBe('NOT_FOUND');
    expect((await request(app).get('/api/v1/products/nope')).status).toBe(404);
  });

  it('GET /plans and /stories — published, sorted', async () => {
    expect((await request(app).get('/api/v1/plans')).body.data.map((p) => p.title)).toEqual(['Business', 'Home']);
    expect((await request(app).get('/api/v1/stories')).body.data.map((s) => s.title)).toEqual(['Tea garden']);
  });

  it('GET /settings/public — texts in both languages', async () => {
    const res = await request(app).get('/api/v1/settings/public');
    expect(res.body.data).toMatchObject({ heroHeadline: 'Fast, affordable internet', shippingFee: 2800, bn: { heroHeadline: 'দ্রুত, সাশ্রয়ী ইন্টারনেট' } });
    expect(res.body.data.id).toBeUndefined();
  });
});
