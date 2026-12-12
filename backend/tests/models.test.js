// Step 3: models + indexes against a real (in-memory) MongoDB replica set.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import * as M from '../src/models/index.js';
import { nextSeq } from '../src/modules/orders/counter.model.js';

let rs;
beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(rs.getUri('starlinkbd'));
  for (const Model of Object.values(M)) await Model.syncIndexes();
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  await rs?.stop();
});

describe('Step 3 — models', () => {
  it('customer emails are unique and lower-cased; secrets never in JSON', async () => {
    const c = await M.Customer.create({ name: 'Nadia', email: 'Nadia@Example.com', passwordHash: 'secret-hash' });
    expect(c.email).toBe('nadia@example.com');
    const json = c.toJSON();
    expect(json.id).toBe(String(c._id));
    expect(json._id).toBeUndefined();
    expect(json.passwordHash).toBeUndefined();
    await expect(M.Customer.create({ name: 'Copy', email: 'nadia@example.com' })).rejects.toThrow(/duplicate key/);
    // select:false keeps the hash out of normal queries
    expect((await M.Customer.findById(c._id)).passwordHash).toBeUndefined();
    expect((await M.Customer.findById(c._id).select('+passwordHash')).passwordHash).toBe('secret-hash');
  });

  it('money must be whole taka; a plan may have no price ("Contact us")', async () => {
    const cat = await M.Category.create({ name: 'Kits', slug: 'kits-t' });
    await expect(M.Product.create({ name: 'Bad', slug: 'bad', category: cat._id, price: 10.5 })).rejects.toThrow(/whole taka/);
    const p = await M.Product.create({ name: 'Kit', slug: 'kit-t', category: cat._id, price: 52000, stockQty: 0 });
    expect(p.toJSON().inStock).toBe(false);
    const plan = await M.Plan.create({ title: 'Fixed site', price: null, ctaType: 'quote' });
    expect(plan.price).toBeNull();
  });

  it('product and category slugs are unique', async () => {
    await M.Category.create({ name: 'A', slug: 'same' });
    await expect(M.Category.create({ name: 'B', slug: 'same' })).rejects.toThrow(/duplicate key/);
  });

  it('order numbers never repeat, even when 25 orders arrive at once', async () => {
    const seqs = await Promise.all(Array.from({ length: 25 }, () => nextSeq('order')));
    expect(new Set(seqs).size).toBe(25);
    expect(Math.min(...seqs)).toBe(1001);
    expect(Math.max(...seqs)).toBe(1025);
  });

  it('alert settings only accept valid emails and Bangladeshi mobile numbers', async () => {
    await expect(M.AlertSettings.create({ _id: 'x1', phones: ['12345'] })).rejects.toThrow();
    await expect(M.AlertSettings.create({ _id: 'x2', emails: ['not-an-email'] })).rejects.toThrow();
    const ok = await M.AlertSettings.create({ _id: 'x3', emails: ['Team@Example.com'], phones: ['01712345678'] });
    expect(ok.emails[0]).toBe('team@example.com');
    expect(ok.events.order.sms).toBe(true); // defaults: orders by email + SMS
    expect(ok.events.request.sms).toBe(false);
  });

  it('expiring collections have TTL indexes (sessions, codes, alerts, audit log)', async () => {
    const ttl = async (Model) => (await Model.collection.indexes()).some((i) => i.expireAfterSeconds !== undefined);
    expect(await ttl(M.Session)).toBe(true);
    expect(await ttl(M.Otp)).toBe(true);
    expect(await ttl(M.Alert)).toBe(true);
    expect(await ttl(M.AuditLog)).toBe(true);
  });

  it('one active code per email + purpose', async () => {
    const row = { email: 'a@b.com', purpose: 'verify_email', codeHash: 'h', expiresAt: new Date(Date.now() + 600_000) };
    await M.Otp.create(row);
    await expect(M.Otp.create(row)).rejects.toThrow(/duplicate key/);
  });

  it('transactions work (needed for orders + stock)', async () => {
    const cat = await M.Category.create({ name: 'Tx', slug: 'tx' });
    const p = await M.Product.create({ name: 'Tx kit', slug: 'tx-kit', category: cat._id, price: 100, stockQty: 1 });
    const session = await mongoose.startSession();
    await expect(
      session.withTransaction(async () => {
        await M.Product.updateOne({ _id: p._id }, { $inc: { stockQty: -1 } }, { session });
        throw new Error('rollback');
      })
    ).rejects.toThrow('rollback');
    await session.endSession();
    expect((await M.Product.findById(p._id)).stockQty).toBe(1); // rolled back
  });
});
