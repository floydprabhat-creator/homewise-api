import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { app } from './app.js';
import { pingDb } from './db/index.js';

// The health check pings Postgres; fake it so these tests need no database.
vi.mock('./db/index.js', async (importOriginal) => ({ ...(await importOriginal<typeof import('./db/index.js')>()), pingDb: vi.fn() }));

// Everything else here stops before any query runs.
describe('app', () => {
  it('GET /api/health is ok when the database answers', async () => {
    vi.mocked(pingDb).mockResolvedValueOnce(undefined as never);
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/health is 503 when the database is unreachable', async () => {
    vi.mocked(pingDb).mockRejectedValueOnce(new Error('down'));
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'unavailable' });
  });

  it('every API response carries the security headers and is not cached (BUG-008, BUG-009)', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['content-security-policy']).toContain("default-src 'none'");
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('unknown routes return JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  it('protected routes need a session', async () => {
    for (const path of ['/api/transactions', '/api/dashboard', '/api/reports/spending', '/api/budgets/2026-11']) {
      expect((await request(app).get(path)).status, path).toBe(401);
    }
  });

  it('malformed JSON is a 400, not a 500', async () => {
    const res = await request(app).post('/api/auth/login').set('content-type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
  });

  it('logout works without a session and clears the cookie', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(204);
    expect(res.headers['set-cookie']?.[0]).toMatch(/hw_session=;/);
  });

  it('register refuses a common password with a field error (BUG-012)', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Weak', email: 'weak@example.com', password: 'Password123' });
    expect(res.status).toBe(400);
    expect(res.body.error.fields.password).toMatch(/too easy to guess/);
  });

  it('login validates its body', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email', password: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('register refuses a NUL character in the name with a 400 (BUG-005)', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'a\u0000b', email: 'nul@example.com', password: 'Str0ng!Passw0rd' });
    expect(res.status).toBe(400);
  });

  it('a body over 100 KB returns 413 (BUG-014)', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@b.com', password: 'x'.repeat(200_000) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
