import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('Step 1 — server basics', () => {
  it('health check: 503 while the database is not connected (uptime monitors alert)', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.data.status).toBe('degraded');
    expect(res.body.data.db).toBe('disconnected');
  });

  it('unknown route → 404 JSON', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, code: 'NOT_FOUND' });
  });

  it('sends security headers, hides Express, never caches', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toContain("default-src 'none'");
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('rejects broken JSON with a clear error', async () => {
    const res = await request(app).post('/api/v1/health').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('BAD_JSON');
  });

  it('rejects non-JSON bodies on changing requests (CSRF guard)', async () => {
    const res = await request(app).post('/api/v1/health').type('form').send('a=1');
    expect(res.status).toBe(415);
  });

  it('blocks MongoDB operator injection', async () => {
    const res = await request(app).post('/api/v1/health').send({ email: { $gt: '' } });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('BAD_INPUT');
  });

  it('rejects bodies over 100 kb', async () => {
    const res = await request(app).post('/api/v1/health').send({ x: 'a'.repeat(120_000) });
    expect(res.status).toBe(413);
  });
});
