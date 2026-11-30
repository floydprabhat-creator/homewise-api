import type { RequestHandler } from 'express';
import { isProduction } from '../config/env.js';

/** Signed file links (receipts, photos) are meant to be opened and cached briefly by the browser. */
const FILES_PREFIX = '/api/files/';

/**
 * Hardening headers for every response. The API only returns JSON, so it can ban everything a page
 * might load (CSP default-src 'none') and refuse to be framed. HSTS is only sent in production, so
 * local http:// development isn't pinned to https.
 *
 * JSON responses carry personal finance data, so they are never stored by the browser or a proxy
 * (Cache-Control: no-store). File responses keep the caching their route sets and get no CSP or framing
 * ban, so the browser's built-in image and PDF viewers still work.
 */
export function createSecurityHeaders({ hsts }: { hsts: boolean }): RequestHandler {
  return (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (hsts) res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');

    if (!req.path.startsWith(FILES_PREFIX)) {
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  };
}

export const securityHeaders = createSecurityHeaders({ hsts: isProduction });
