import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorHandler } from './error-handler.js';
import { containsNul, validate } from './validate.js';

describe('containsNul', () => {
  it('finds a NUL in strings, nested objects, arrays and keys', () => {
    expect(containsNul('a\u0000b')).toBe(true);
    expect(containsNul({ note: 'a\u0000b' })).toBe(true);
    expect(containsNul({ a: { b: ['ok', 'x\u0000'] } })).toBe(true);
    expect(containsNul({ 'k\u0000ey': 'ok' })).toBe(true);
  });

  it('accepts normal text, unicode, numbers and empty input', () => {
    expect(containsNul('चाय ☕ مرحبا 🏠')).toBe(false);
    expect(containsNul({ n: 5, ok: true, none: null, list: [] })).toBe(false);
    expect(containsNul(undefined)).toBe(false);
  });
});

const app = express();
app.use(express.json());
app.post('/body', validate({ body: z.object({ name: z.string() }) }), (req, res) => void res.json(req.body));
app.get('/query', validate({ query: z.object({ q: z.string().optional() }) }), (_req, res) => void res.json(res.locals.query));
app.get('/params/:id', validate({ params: z.object({ id: z.string() }) }), (_req, res) => void res.json(res.locals.params));
app.use(errorHandler);

describe('validate rejects NUL characters with a 400', () => {
  it('in the body', async () => {
    const res = await request(app).post('/body').send({ name: 'a\u0000b' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('in the query string', async () => {
    expect((await request(app).get('/query?q=a%00b')).status).toBe(400);
  });

  it('in a path parameter', async () => {
    expect((await request(app).get('/params/a%00b')).status).toBe(400);
  });

  it('but still accepts normal input', async () => {
    const res = await request(app).post('/body').send({ name: 'चाय ☕' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ name: 'चाय ☕' });
    expect((await request(app).get('/query?q=tea')).body).toEqual({ q: 'tea' });
  });
});
