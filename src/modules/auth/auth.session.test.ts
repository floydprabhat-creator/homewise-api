import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signSessionToken } from '../../lib/jwt.js';
import * as householdsRepository from '../households/households.repository.js';
import * as usersRepository from '../users/users.repository.js';
import { resolveSession, revokeSession } from './auth.service.js';

vi.mock('../users/users.repository.js');
vi.mock('../households/households.repository.js');

const user = (over: object = {}) => ({ id: 'u1', tokenVersion: 2, passwordChangedAt: null, ...over }) as never;

beforeEach(() => {
  vi.mocked(usersRepository.findById).mockReset();
  vi.mocked(usersRepository.bumpTokenVersion).mockReset();
  vi.mocked(householdsRepository.findActiveMembership).mockResolvedValue(undefined);
});

describe('resolveSession', () => {
  it('accepts a token whose version matches the user', async () => {
    vi.mocked(usersRepository.findById).mockResolvedValue(user());
    expect(await resolveSession('u1', Date.now(), 2)).toMatchObject({ userId: 'u1', tokenVersion: 2 });
  });

  it('rejects a token from before the user logged out (older version)', async () => {
    vi.mocked(usersRepository.findById).mockResolvedValue(user({ tokenVersion: 3 }));
    expect(await resolveSession('u1', Date.now(), 2)).toBeNull();
  });

  it('rejects a version from the future', async () => {
    vi.mocked(usersRepository.findById).mockResolvedValue(user());
    expect(await resolveSession('u1', Date.now(), 9)).toBeNull();
  });

  it('still rejects a token issued before the last password change', async () => {
    vi.mocked(usersRepository.findById).mockResolvedValue(user({ passwordChangedAt: new Date() }));
    expect(await resolveSession('u1', Date.now() - 60_000, 2)).toBeNull();
  });

  it('rejects an unknown user', async () => {
    vi.mocked(usersRepository.findById).mockResolvedValue(undefined);
    expect(await resolveSession('ghost', Date.now(), 0)).toBeNull();
  });
});

describe('revokeSession (logout)', () => {
  it('bumps the version the token was issued under', async () => {
    await revokeSession(signSessionToken('u1', 2));
    expect(usersRepository.bumpTokenVersion).toHaveBeenCalledWith('u1', 2);
  });

  it('does nothing for a missing, empty or invalid token', async () => {
    await revokeSession(undefined);
    await revokeSession('');
    await revokeSession('not-a-jwt');
    expect(usersRepository.bumpTokenVersion).not.toHaveBeenCalled();
  });
});
