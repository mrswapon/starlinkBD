// Step 3: `npm run seed` against an in-memory MongoDB (runs the real script).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import mongoose from 'mongoose';
import argon2 from 'argon2';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import * as M from '../src/models/index.js';

const run = promisify(execFile);
let rs;
let uri;

const seed = (args = [], env = {}) =>
  run('node', ['src/seed/index.js', ...args], {
    env: { ...process.env, NODE_ENV: 'development', MONGO_URI: uri, SEED_ADMIN_EMAIL: 'owner@starlinkbd.test', SEED_ADMIN_PASSWORD: 'Strong-pass-2026', ...env },
  });

beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  uri = rs.getUri('starlinkbd');
  await mongoose.connect(uri);
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  await rs?.stop();
});

describe('Step 3 — seed', () => {
  it('fills an empty database with the starting content and the first super admin', async () => {
    const { stdout } = await seed();
    expect(stdout).toContain('✔ products: 8');
    expect(await M.Category.countDocuments()).toBe(4);
    expect(await M.Product.countDocuments()).toBe(8); // no demo products
    expect(await M.Plan.countDocuments()).toBe(3);
    expect(await M.Story.countDocuments()).toBe(5);

    const kit = await M.Product.findOne({ slug: 'standard-kit' }).populate('category');
    expect(kit.category.slug).toBe('kits');
    expect(kit.nameBn).toBeTruthy(); // Bangla came along

    const settings = await M.Settings.findById('site');
    expect(settings.heroHeadline).toBe('Fast, affordable internet');
    expect(settings.bn.heroHeadline).toBeTruthy();
    expect(settings.faqs.length).toBeGreaterThan(0);

    expect((await M.Pricing.findById('pricing')).kit).toBeGreaterThan(0);
    expect(await M.AlertSettings.exists({ _id: 'alerts' })).toBeTruthy();

    const admin = await M.Admin.findOne({ email: 'owner@starlinkbd.test' }).select('+passwordHash');
    expect(admin.role).toBe('super_admin');
    expect(admin.status).toBe('active');
    expect(admin.passwordHash).toMatch(/^\$argon2id\$/);
    expect(await argon2.verify(admin.passwordHash, 'Strong-pass-2026')).toBe(true);
  }, 60_000);

  it('running it again changes nothing (safe to repeat)', async () => {
    const { stdout } = await seed([], { SEED_ADMIN_EMAIL: 'second@starlinkbd.test' });
    expect(stdout).toContain('products: already there');
    expect(await M.Product.countDocuments()).toBe(8);
    expect(await M.Admin.countDocuments()).toBe(1); // never adds a second admin
  }, 60_000);

  it('--reset re-creates the content but keeps admins and orders', async () => {
    await M.Product.updateOne({ slug: 'standard-kit' }, { price: 1 });
    await seed(['--reset']);
    expect((await M.Product.findOne({ slug: 'standard-kit' })).price).toBe(52000);
    expect(await M.Admin.countDocuments()).toBe(1);
  }, 60_000);

  it('refuses to run in production without --force', async () => {
    await expect(seed([], { NODE_ENV: 'production', APP_URL: 'https://starlinkbd.example', ADMIN_PATH: 'test-admin-path', SMTP_HOST: 'smtp.x.com', SMTP_USER: 'u', SMTP_PASS: 'p', MAIL_FROM: 'a@b.com' })).rejects.toMatchObject({
      stderr: expect.stringContaining('does not run in production'),
    });
  }, 60_000);

  it('rejects a weak first-admin password', async () => {
    await M.Admin.deleteMany({});
    await expect(seed([], { SEED_ADMIN_PASSWORD: 'short' })).rejects.toMatchObject({ stderr: expect.stringContaining('at least 10 characters') });
    expect(await M.Admin.countDocuments()).toBe(0);
  }, 60_000);
});
