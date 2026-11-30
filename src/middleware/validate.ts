import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../utils/app-error.js';

type Schemas = { body?: ZodType; params?: ZodType; query?: ZodType };

const MAX_DEPTH = 10;

/** True if any string (or object key) inside `value` contains a NUL character. */
export function containsNul(value: unknown, depth = 0): boolean {
  if (typeof value === 'string') return value.includes('\u0000');
  if (value === null || typeof value !== 'object' || depth > MAX_DEPTH) return false;
  if (Array.isArray(value)) return value.some((item) => containsNul(item, depth + 1));
  return Object.entries(value).some(([key, item]) => key.includes('\u0000') || containsNul(item, depth + 1));
}

/** Postgres can't store NUL in text, so it would otherwise surface as a 500. */
const noNul = () => AppError.badRequest("Text can't contain null characters");

/**
 * Parses the request with Zod. The parsed body replaces req.body; parsed params and query
 * go to res.locals.params / res.locals.query because Express 5 makes req.query read-only.
 * A ZodError is passed on to the error handler, which turns it into a 400 with field errors.
 * Input containing a NUL character is refused with a 400 before it reaches the schema or the database.
 */
export function validate(schemas: Schemas): RequestHandler {
  return (req, res, next) => {
    if (schemas.body) {
      if (containsNul(req.body)) throw noNul();
      req.body = schemas.body.parse(req.body ?? {});
    }
    if (schemas.params) {
      if (containsNul(req.params)) throw noNul();
      res.locals.params = schemas.params.parse(req.params);
    }
    if (schemas.query) {
      if (containsNul(req.query)) throw noNul();
      res.locals.query = schemas.query.parse(req.query);
    }
    next();
  };
}
