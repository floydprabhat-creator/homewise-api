import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createSecurityHeaders } from './security-headers.js';

const appWith = (hsts: boolean) => {
  const app = express();
  app.use(createSecurityHeaders({ hsts }));
  app.get('/api/data', (_req, res) => void res.json({ ok: true }));
  app.get('/api/files/households/a/b.png', (_req, res) => {
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send('file');
  });
  return app;
};

describe('security headers on API responses', () => {
  it('sets the hardening headers and no-store (BUG-008, BUG-009)', async () => {
    const res = await request(appWith(false)).get('/api/data');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['content-security-policy']).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('sends HSTS only when enabled (production)', async () => {
    expect((await request(appWith(false)).get('/api/data')).headers['strict-transport-security']).toBeUndefined();
    expect((await request(appWith(true)).get('/api/data')).headers['strict-transport-security']).toContain('max-age=');
  });

  it('leaves file responses cacheable and without a CSP, but still nosniff', async () => {
    const res = await request(appWith(true)).get('/api/files/households/a/b.png');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['cache-control']).toBe('private, max-age=300');
    expect(res.headers['content-security-policy']).toBeUndefined();
    expect(res.headers['x-frame-options']).toBeUndefined();
  });
});
