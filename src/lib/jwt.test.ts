import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { signSessionToken, verifySessionToken } from './jwt.js';

const SECRET = 'test-secret-test-secret-test-secret-1234'; // set in vitest.config.ts

describe('session token', () => {
  it('carries the user and the session version', () => {
    const verified = verifySessionToken(signSessionToken('user-1', 3));
    expect(verified).toMatchObject({ userId: 'user-1', tokenVersion: 3 });
    expect(verified!.issuedAtMs).toBeGreaterThan(Date.now() - 5_000);
  });

  it('defaults to version 0', () => {
    expect(verifySessionToken(signSessionToken('user-1'))!.tokenVersion).toBe(0);
  });

  it('treats a token issued before versions existed as version 0, so deploying does not sign anyone out', () => {
    const legacy = jwt.sign({ iatMs: Date.now() }, SECRET, { subject: 'user-1', expiresIn: '7d', algorithm: 'HS256' });
    expect(verifySessionToken(legacy)).toMatchObject({ userId: 'user-1', tokenVersion: 0 });
  });

  it('rejects a tampered token and one signed with another secret', () => {
    const token = signSessionToken('user-1', 0);
    expect(verifySessionToken(token.slice(0, -2) + 'xx')).toBeNull();
    expect(verifySessionToken(jwt.sign({ ver: 0 }, 'another-secret-another-secret-123456', { subject: 'user-1' }))).toBeNull();
  });
});
