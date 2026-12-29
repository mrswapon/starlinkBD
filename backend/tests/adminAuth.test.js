// Step 5: admin sign-in, sessions, lockout, password reset/change, sign out everywhere.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import argon2 from 'argon2';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

// capture emails instead of sending them
const sent = [];
vi.mock('../src/services/mailer.js', () => ({
  sendMail: async (m) => { sent.push(m); return { messageId: 'test' }; },
  verifyMail: async () => ({ ok: true }),
  closeMail: () => {},
}));

const { createApp } = await import('../src/app.js');
const M = await import('../src/models/index.js');

const app = createApp();
let rs;
const EMAIL = 'boss@starlinkbd.test';
const PASS = 'Start-pass-2026';
const lastCode = () => sent.at(-1).text.match(/\b(\d{6})\b/)[1];
const cookieOf = (res, name) => (res.headers['set-cookie'] ?? []).find((c) => c.startsWith(`${name}=`));

async function signIn(agent = request.agent(app), password = PASS) {
  const step1 = await agent.post('/api/v1/admin/auth/login').send({ email: EMAIL, password });
  expect(step1.status).toBe(200);
  const step2 = await agent.post('/api/v1/admin/auth/login/verify').send({ loginToken: step1.body.data.loginToken, code: lastCode() });
  expect(step2.status).toBe(200);
  return { agent, res: step2 };
}

beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(rs.getUri('starlinkbd'));
  for (const Model of Object.values(M)) await Model.syncIndexes();
}, 120_000);

beforeEach(async () => {
  sent.length = 0;
  await Promise.all([M.Admin.deleteMany({}), M.Session.deleteMany({}), M.Otp.deleteMany({}), M.AuditLog.deleteMany({})]);
  await M.Admin.create({ name: 'Boss', email: EMAIL, passwordHash: await argon2.hash(PASS), role: 'super_admin', status: 'active' });
});

afterAll(async () => {
  await mongoose.disconnect();
  await rs?.stop();
});

describe('Step 5 — admin sign-in', () => {
  it('wrong password and unknown email get the same answer', async () => {
    const a = await request(app).post('/api/v1/admin/auth/login').send({ email: EMAIL, password: 'nope' });
    const b = await request(app).post('/api/v1/admin/auth/login').send({ email: 'ghost@x.com', password: 'nope' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.message).toBe('Invalid email or password.');
    expect(b.body.message).toBe(a.body.message);
    expect(sent).toHaveLength(0);
  });

  it('password → code by email → httpOnly cookies → /me', async () => {
    const agent = request.agent(app);
    const step1 = await agent.post('/api/v1/admin/auth/login').send({ email: 'BOSS@starlinkbd.test ', password: PASS });
    expect(step1.body.data).toMatchObject({ needsCode: true, email: EMAIL });
    expect(sent[0].to).toBe(EMAIL);
    expect(sent[0].subject).toMatch(/sign-in code/);

    const wrong = await agent.post('/api/v1/admin/auth/login/verify').send({ loginToken: step1.body.data.loginToken, code: '000000' === lastCode() ? '111111' : '000000' });
    expect(wrong.status).toBe(400);
    expect(wrong.body.code).toBe('OTP_INVALID');

    const ok = await agent.post('/api/v1/admin/auth/login/verify').send({ loginToken: step1.body.data.loginToken, code: lastCode() });
    expect(ok.status).toBe(200);
    expect(ok.body.data.admin).toMatchObject({ email: EMAIL, role: 'super_admin', name: 'Boss' });
    const at = cookieOf(ok, 'sb_admin_at');
    expect(at).toMatch(/HttpOnly/i);
    expect(at).toMatch(/Path=\/api\/v1\/admin/);
    expect(at).toMatch(/SameSite=Lax/i);
    expect(cookieOf(ok, 'sb_admin_rt')).toMatch(/Path=\/api\/v1\/admin\/auth/);

    const me = await agent.get('/api/v1/admin/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.admin.email).toBe(EMAIL);
    expect(JSON.stringify(me.body)).not.toMatch(/passwordHash/);
    expect(await M.AuditLog.countDocuments({ action: 'Signed in' })).toBe(1);
  });

  it('a code works once; the code alone (without the login token) is useless', async () => {
    const agent = request.agent(app);
    const step1 = await agent.post('/api/v1/admin/auth/login').send({ email: EMAIL, password: PASS });
    const code = lastCode();
    expect((await agent.post('/api/v1/admin/auth/login/verify').send({ loginToken: 'x'.repeat(40), code })).body.code).toBe('NO_PENDING');
    expect((await agent.post('/api/v1/admin/auth/login/verify').send({ loginToken: step1.body.data.loginToken, code })).status).toBe(200);
    const again = await agent.post('/api/v1/admin/auth/login/verify').send({ loginToken: step1.body.data.loginToken, code });
    expect(again.status).toBe(400);
    expect(again.body.code).toBe('OTP_EXPIRED');
  });

  it('no cookie → 401; admin pages need a session', async () => {
    const res = await request(app).get('/api/v1/admin/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHENTICATED');
  });

  it('5 wrong passwords lock the account for 15 minutes (even the right password)', async () => {
    let last;
    for (let i = 0; i < 5; i++) last = await request(app).post('/api/v1/admin/auth/login').send({ email: EMAIL, password: 'wrong-pass' });
    expect(last.body.code).toBe('LOCKED');
    expect(last.body.message).toMatch(/Try again in 15 minutes/);
    const right = await request(app).post('/api/v1/admin/auth/login').send({ email: EMAIL, password: PASS });
    expect(right.status).toBe(401);
    expect(right.body.code).toBe('LOCKED');
    expect(sent).toHaveLength(0);
  });

  it('refresh rotates the token; re-using an old one ends every session (stolen token)', async () => {
    const { agent, res } = await signIn();
    const oldRt = cookieOf(res, 'sb_admin_rt').split(';')[0];
    const r1 = await agent.post('/api/v1/admin/auth/refresh');
    expect(r1.status).toBe(200);
    expect(cookieOf(r1, 'sb_admin_rt').split(';')[0]).not.toBe(oldRt);
    expect((await agent.get('/api/v1/admin/auth/me')).status).toBe(200);

    // attacker replays the old refresh token
    const replay = await request(app).post('/api/v1/admin/auth/refresh').set('Cookie', oldRt);
    expect(replay.status).toBe(401);
    expect(await M.Session.countDocuments()).toBe(0);
    expect((await agent.get('/api/v1/admin/auth/me')).status).toBe(401); // the real admin is out too
  });

  it('a deactivated admin is out on the next request', async () => {
    const { agent } = await signIn();
    await M.Admin.updateOne({ email: EMAIL }, { status: 'disabled' });
    expect((await agent.get('/api/v1/admin/auth/me')).status).toBe(401);
  });

  it('logout ends this session; logout-all ends every device', async () => {
    const one = await signIn();
    const two = await signIn();
    expect(await M.Session.countDocuments()).toBe(2);
    expect((await one.agent.post('/api/v1/admin/auth/logout')).status).toBe(204);
    expect((await one.agent.get('/api/v1/admin/auth/me')).status).toBe(401);
    expect((await two.agent.get('/api/v1/admin/auth/me')).status).toBe(200);
    const three = await signIn();
    expect((await three.agent.post('/api/v1/admin/auth/logout-all')).status).toBe(204);
    expect((await two.agent.get('/api/v1/admin/auth/me')).status).toBe(401);
    expect(await M.Session.countDocuments()).toBe(0);
  });
});

describe('Step 5 — passwords', () => {
  it('forgot → code → reset (once) → old sessions end → new password works', async () => {
    const { agent } = await signIn();
    expect((await request(app).post('/api/v1/admin/auth/password/forgot').send({ email: 'ghost@x.com' })).status).toBe(200); // no hint
    sent.length = 0;
    await request(app).post('/api/v1/admin/auth/password/forgot').send({ email: EMAIL });
    expect(sent[0].subject).toMatch(/password reset/i);
    const v = await request(app).post('/api/v1/admin/auth/password/verify').send({ email: EMAIL, code: lastCode() });
    const { resetToken } = v.body.data;

    const weak = await request(app).post('/api/v1/admin/auth/password/reset').send({ email: EMAIL, resetToken, password: 'short1' });
    expect(weak.body).toMatchObject({ code: 'password', message: 'Use at least 10 characters.' });

    await new Promise((r) => setTimeout(r, 1100)); // token issued in an earlier second than the change
    expect((await request(app).post('/api/v1/admin/auth/password/reset').send({ email: EMAIL, resetToken, password: 'New-pass-2027' })).status).toBe(200);
    expect((await agent.get('/api/v1/admin/auth/me')).status).toBe(401); // signed out everywhere
    const reuse = await request(app).post('/api/v1/admin/auth/password/reset').send({ email: EMAIL, resetToken, password: 'Other-pass-2028' });
    expect(reuse.body.code).toBe('TOKEN_EXPIRED');
    await signIn(request.agent(app), 'New-pass-2027');
  });

  it('change password: checks the current one, the rules, and signs out other devices', async () => {
    const mine = await signIn();
    const other = await signIn();
    const bad = await mine.agent.post('/api/v1/admin/auth/password/change').send({ current: 'nope', next: 'Brand-new-2027' });
    expect(bad.body).toMatchObject({ code: 'current', message: 'Your current password is not correct.' });
    const weak = await mine.agent.post('/api/v1/admin/auth/password/change').send({ current: PASS, next: 'abcdefghijk' });
    expect(weak.body).toMatchObject({ code: 'next', message: 'Use letters and at least one number.' });
    const same = await mine.agent.post('/api/v1/admin/auth/password/change').send({ current: PASS, next: PASS });
    expect(same.body.code).toBe('next');
    const good = await mine.agent.post('/api/v1/admin/auth/password/change').send({ current: PASS, next: 'Brand-new-2027' });
    expect(good.body.data.signedOutOthers).toBe(1);
    expect((await mine.agent.get('/api/v1/admin/auth/me')).status).toBe(200);
    expect((await other.agent.get('/api/v1/admin/auth/me')).status).toBe(401);
  });

  it('change name', async () => {
    const { agent } = await signIn();
    expect((await agent.patch('/api/v1/admin/auth/me').send({ name: ' ' })).body.code).toBe('name');
    expect((await agent.patch('/api/v1/admin/auth/me').send({ name: 'Swapon' })).body.data.admin.name).toBe('Swapon');
    expect((await agent.get('/api/v1/admin/auth/me')).body.data.admin.name).toBe('Swapon');
  });
});
