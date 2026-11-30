import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../app.js';

const run = (secret?: string) => {
  const req = request(app).post('/api/internal/jobs/expire-invites/run');
  return secret === undefined ? req : req.set('x-cron-secret', secret);
};

describe('job endpoint secret (BUG-010)', () => {
  it('refuses a missing or wrong secret with 401', async () => {
    expect((await run()).status).toBe(401);
    expect((await run('wrong')).status).toBe(401);
  });

  it('throttles repeated wrong secrets with 429, so the secret cannot be guessed', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 15; i++) statuses.push((await run(`guess-${i}`)).status);

    expect(statuses.slice(0, 7)).toEqual(Array(7).fill(401)); // 2 earlier + these stay under the limit of 10
    expect(statuses).toContain(429);
    expect(statuses.at(-1)).toBe(429);
    // Once throttled, even the right secret waits for the window to pass.
    expect((await run('test-cron-secret-1234')).status).toBe(429);
  });
});
