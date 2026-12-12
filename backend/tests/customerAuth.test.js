// Step 7: customer register → verify → session; login rules; forgot/reset password.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const sent = [];
vi.mock('../src/services/mailer.js', () => ({ sendMail: async (m) => { sent.push(m); }, verifyMail: async () => ({ ok: true }), closeMail: () => {} }));

const { createApp } = await import('../src/app.js');
const M = await import('../src/models/index.js');
const app = createApp();
let rs;
const lastCode = () => sent.at(-1).text.match(/\b(\d{6})\b/)[1];
const NEW = { name: 'Nadia Islam', email: 'Nadia@Example.com', phone: '01712 345678', password: 'river-tea-77' };
const cookieOf = (res, name) => (res.headers['set-cookie'] ?? []).find((c) => c.startsWith(`${name}=`));

async function registerAndVerify(agent = request.agent(app), body = NEW) {
  await agent.post('/api/v1/auth/register').send(body);
  const v = await agent.post('/api/v1/auth/verify').send({ email: body.email, code: lastCode() });
  expect(v.status).toBe(200);
  return { agent, res: v };
}

beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(rs.getUri('starlinkbd'));
  for (const Model of Object.values(M)) await Model.syncIndexes();
}, 120_000);

beforeEach(async () => {
  sent.length = 0;
  await Promise.all([M.Customer.deleteMany({}), M.Session.deleteMany({}), M.Otp.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await rs?.stop();
});

describe('Step 7 — register + verify', () => {
  it('checks the form like the website does', async () => {
    const bad = async (extra) => (await request(app).post('/api/v1/auth/register').send({ ...NEW, ...extra })).body;
    expect(await bad({ name: 'A' })).toMatchObject({ field: 'name' });
    expect(await bad({ email: 'nope' })).toMatchObject({ field: 'email' });
    expect(await bad({ phone: '12345' })).toMatchObject({ field: 'phone', message: 'Enter a valid Bangladeshi number, e.g. 01712 345678.' });
    expect(await bad({ password: 'short1' })).toMatchObject({ field: 'password', message: 'Use at least 8 characters.' });
    expect(await bad({ password: 'onlyletters' })).toMatchObject({ field: 'password' });
    expect(sent).toHaveLength(0);
  });

  it('register → code by email → verify signs in (httpOnly cookies) → /me', async () => {
    const agent = request.agent(app);
    const r = await agent.post('/api/v1/auth/register').send(NEW);
    expect(r.status).toBe(201);
    expect(r.body.data).toEqual({ email: 'nadia@example.com' });
    expect(sent[0]).toMatchObject({ to: 'nadia@example.com' });
    expect(sent[0].subject).toMatch(/verification code/);
    expect((await M.Customer.findOne({ email: 'nadia@example.com' })).emailVerified).toBe(false);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401); // not signed in before verifying

    const v = await agent.post('/api/v1/auth/verify').send({ email: NEW.email, code: lastCode() });
    expect(v.body.data.user).toMatchObject({ name: 'Nadia Islam', email: 'nadia@example.com', phone: '01712345678' });
    expect(cookieOf(v, 'sb_at')).toMatch(/HttpOnly/i);
    expect(cookieOf(v, 'sb_rt')).toMatch(/Path=\/api\/v1\/auth/);
    const me = await agent.get('/api/v1/auth/me');
    expect(me.body.data.user.email).toBe('nadia@example.com');
    expect(JSON.stringify(me.body)).not.toMatch(/passwordHash/);
  });

  it('a verified email can’t register again; an unverified one starts over', async () => {
    await request(app).post('/api/v1/auth/register').send(NEW);
    await request(app).post('/api/v1/auth/register').send({ ...NEW, name: 'Nadia Second' }); // still unverified → overwritten
    expect((await M.Customer.findOne({ email: 'nadia@example.com' })).name).toBe('Nadia Second');
    await request(app).post('/api/v1/auth/verify').send({ email: NEW.email, code: lastCode() });
    const again = await request(app).post('/api/v1/auth/register').send(NEW);
    expect(again.status).toBe(409);
    expect(again.body).toMatchObject({ code: 'EMAIL_TAKEN', message: 'An account with this email already exists. Please sign in.' });
  });

  it('resend: at most once a minute, silent for unknown emails', async () => {
    await request(app).post('/api/v1/auth/register').send(NEW);
    expect((await request(app).post('/api/v1/auth/verify/resend').send({ email: NEW.email })).status).toBe(200);
    expect(sent).toHaveLength(1); // too soon → no second email
    await M.Otp.updateOne({ email: 'nadia@example.com' }, { $set: { updatedAt: new Date(Date.now() - 61_000) } }, { timestamps: false });
    await request(app).post('/api/v1/auth/verify/resend').send({ email: NEW.email });
    expect(sent).toHaveLength(2);
    expect((await request(app).post('/api/v1/auth/verify/resend').send({ email: 'ghost@x.com' })).status).toBe(200);
    expect(sent).toHaveLength(2);
  });
});

describe('Step 7 — login', () => {
  it('wrong password / unknown email: same message', async () => {
    await registerAndVerify();
    const a = await request(app).post('/api/v1/auth/login').send({ email: NEW.email, password: 'wrong-pass-1' });
    const b = await request(app).post('/api/v1/auth/login').send({ email: 'ghost@x.com', password: 'wrong-pass-1' });
    expect(a.status).toBe(401);
    expect(a.body.message).toBe('Invalid email or password.');
    expect(b.body.message).toBe(a.body.message);
  });

  it('not verified → 403 EMAIL_NOT_VERIFIED and a new code', async () => {
    await request(app).post('/api/v1/auth/register').send(NEW);
    await M.Otp.deleteMany({});
    sent.length = 0;
    const res = await request(app).post('/api/v1/auth/login').send({ email: NEW.email, password: NEW.password });
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ code: 'EMAIL_NOT_VERIFIED', message: 'Please verify your email first. We sent you a new code.' });
    expect(sent).toHaveLength(1);
  });

  it('blocked accounts can’t sign in, and are signed out', async () => {
    const { agent } = await registerAndVerify();
    await M.Customer.updateOne({ email: 'nadia@example.com' }, { status: 'blocked' });
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
    const res = await request(app).post('/api/v1/auth/login').send({ email: NEW.email, password: NEW.password });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('BLOCKED');
  });

  it('sign out → sign in with the password → refresh rotates', async () => {
    const { agent } = await registerAndVerify();
    expect((await agent.post('/api/v1/auth/logout')).status).toBe(204);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
    const login = await agent.post('/api/v1/auth/login').send({ email: 'NADIA@example.com', password: NEW.password });
    expect(login.status).toBe(200);
    expect(login.body.data.user.name).toBe('Nadia Islam');
    const r = await agent.post('/api/v1/auth/refresh');
    expect(r.status).toBe(200);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(200);
  });

  it('customer and admin sessions are separate', async () => {
    const { agent } = await registerAndVerify();
    expect((await agent.get('/api/v1/admin/auth/me')).status).toBe(401);
    expect((await agent.get('/api/v1/admin/products')).status).toBe(401);
  });
});

describe('Step 7 — forgot / reset password', () => {
  it('always 200; code → reset token → new password works, old one doesn’t, all sessions end, token single use', async () => {
    const { agent } = await registerAndVerify();
    expect((await request(app).post('/api/v1/auth/password/forgot').send({ email: 'ghost@x.com' })).status).toBe(200);
    sent.length = 0;
    await request(app).post('/api/v1/auth/password/forgot').send({ email: NEW.email });
    expect(sent[0].subject).toMatch(/password reset/i);
    const { resetToken } = (await request(app).post('/api/v1/auth/password/verify').send({ email: NEW.email, code: lastCode() })).body.data;
    expect((await request(app).post('/api/v1/auth/password/reset').send({ email: NEW.email, resetToken, password: 'short' })).body.field).toBe('password');
    await new Promise((r) => setTimeout(r, 1100));
    expect((await request(app).post('/api/v1/auth/password/reset').send({ email: NEW.email, resetToken, password: 'new-pass-2027' })).status).toBe(200);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
    expect((await request(app).post('/api/v1/auth/login').send({ email: NEW.email, password: NEW.password })).status).toBe(401);
    expect((await request(app).post('/api/v1/auth/login').send({ email: NEW.email, password: 'new-pass-2027' })).status).toBe(200);
    const reuse = await request(app).post('/api/v1/auth/password/reset').send({ email: NEW.email, resetToken, password: 'other-pass-2028' });
    expect(reuse.body.code).toBe('TOKEN_EXPIRED');
  });
});
