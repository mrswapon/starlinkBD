// Step 12: production env checks, health with a database, test-folder image rule.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const run = promisify(execFile);
const PROD_OK = {
  NODE_ENV: 'production', MONGO_URI: 'mongodb://127.0.0.1:1/starlinkbd', APP_URL: 'https://starlinkbd.example', ADMIN_PATH: 'test-admin-path', ADMIN_URL: '',
  SMTP_HOST: 'smtp.x.com', SMTP_USER: 'u', SMTP_PASS: 'p', MAIL_FROM: 'a@b.com', MONGO_DB: '', CLOUDINARY_CLOUD_NAME: '', CLOUDINARY_API_KEY: '', CLOUDINARY_API_SECRET: '',
};
// loads only config/env.js in a child process; resolves with its output, rejects when it exits with 1
const loadEnv = (env) =>
  run(process.execPath, ['--input-type=module', '-e', "const { config } = await import('./src/config/env.js'); console.log(JSON.stringify({ db: config.dbName, opts: config.mongoOptions, folder: config.cloudinary.folder, adminUrl: config.auth.adminUrl }))"], {
    env: { ...process.env, ...PROD_OK, ...env },
  });

describe('Step 12 — production settings are checked on start', () => {
  it('a correct production env starts', async () => {
    const { stdout } = await loadEnv({});
    expect(JSON.parse(stdout)).toEqual({ db: 'starlinkbd', opts: {}, folder: 'starlinkbd', adminUrl: 'https://starlinkbd.example/test-admin-path' });
  }, 30_000);

  it('ADMIN_URL: admin links use the admin domain', async () => {
    const { stdout } = await loadEnv({ ADMIN_URL: 'https://admin.starlinkbd.example/' });
    expect(JSON.parse(stdout).adminUrl).toBe('https://admin.starlinkbd.example');
  }, 30_000);

  it.each([
    [{ APP_URL: 'http://starlinkbd.example' }, 'APP_URL: must be https'],
    [{ ADMIN_PATH: '' }, 'ADMIN_PATH'],
    [{ ADMIN_URL: 'http://admin.starlinkbd.example' }, 'ADMIN_URL: must be https'],
    [{ MONGO_DB: 'starlinkbd_test' }, 'a *_test database can not be used in production'],
    [{ MONGO_URI: 'mongodb://127.0.0.1:1/starlinkbd_test' }, 'a *_test database can not be used in production'],
    [{ ADMIN_LOGIN_OTP: 'false' }, 'ADMIN_LOGIN_OTP: must be true'],
  ])('refuses %o', async (env, message) => {
    await expect(loadEnv(env)).rejects.toMatchObject({ stderr: expect.stringContaining(message) });
  }, 30_000);

  it('MONGO_DB switches the database for development / tests', async () => {
    const { stdout } = await loadEnv({ NODE_ENV: 'development', MONGO_DB: 'starlinkbd_test', CLOUDINARY_FOLDER: 'starlinkbd-test' });
    expect(JSON.parse(stdout)).toMatchObject({ db: 'starlinkbd_test', opts: { dbName: 'starlinkbd_test' }, folder: 'starlinkbd-test' });
  }, 30_000);
});

describe('Step 12 — health check with the database up', () => {
  let mem;
  beforeAll(async () => {
    mem = await MongoMemoryServer.create();
    await mongoose.connect(mem.getUri('starlinkbd'));
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await mem?.stop();
  });

  it('200 ok, and nothing secret in the answer', async () => {
    const { createApp } = await import('../src/app.js');
    const res = await request(createApp()).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { status: 'ok', db: 'connected' } });
    expect(Object.keys(res.body.data).sort()).toEqual(['db', 'status', 'uptime']);
  });
});

describe('Step 12 — a test server can never delete live photos', () => {
  it('deletes only inside its own CLOUDINARY_FOLDER; saving accepts our cloud in any root', async () => {
    const { stdout } = await run(process.execPath, ['--input-type=module', '-e', `
      const c = await import('./src/services/cloudinary.js');
      const img = (id) => ({ url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/' + id + '.jpg', publicId: id });
      console.log(JSON.stringify({
        deleteTest: c.canDelete('starlinkbd-test/products/a1'),
        deleteLive: c.canDelete('starlinkbd/products/a1'),
        saveLive: c.isOurImage(img('starlinkbd/products/a1'), 'products'),
        saveTest: c.isOurImage(img('starlinkbd-test/products/a1'), 'products'),
        wrongFolder: c.isOurImage(img('starlinkbd/stories/a1'), 'products'),
        otherCloud: c.isOurImage({ url: 'https://res.cloudinary.com/evil/image/upload/v1/starlinkbd/products/a1.jpg', publicId: 'starlinkbd/products/a1' }, 'products'),
        sign: c.signUpload('products').folder,
      }));`], {
      env: { ...process.env, NODE_ENV: 'development', CLOUDINARY_CLOUD_NAME: 'demo-cloud', CLOUDINARY_API_KEY: 'k', CLOUDINARY_API_SECRET: 's', CLOUDINARY_FOLDER: 'starlinkbd-test' },
    });
    expect(JSON.parse(stdout)).toEqual({ deleteTest: true, deleteLive: false, saveLive: true, saveTest: true, wrongFolder: false, otherCloud: false, sign: 'starlinkbd-test/products' });
  }, 30_000);
});

describe('Step 12 — restore refuses to overwrite live data by accident', () => {
  const restore = (args) =>
    run(process.execPath, ['src/scripts/db.js', 'restore', 'backups/none', ...args], {
      env: { ...process.env, NODE_ENV: 'development', MONGO_URI: 'mongodb://127.0.0.1:1/starlinkbd', MONGO_DB: '' }, // unreachable: must stop before connecting
    });
  it.each([
    [['--to', 'starlinkbd'], 'is not a *_test database'],
    [[], 'give the target database'],
  ])('%o', async (args, message) => {
    await expect(restore(args)).rejects.toMatchObject({ stderr: expect.stringContaining(message) });
  }, 30_000);
});
