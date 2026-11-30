import { withTransaction } from '../../db/transaction.js';
import { verifySessionToken } from '../../lib/jwt.js';
import { comparePassword, hashPassword } from '../../lib/password.js';
import type { User } from '../../db/schema/index.js';
import { AppError } from '../../utils/app-error.js';
import type { SessionAuth } from '../../utils/auth.js';
import { isUniqueViolation } from '../../utils/db-errors.js';
import * as householdsRepository from '../households/households.repository.js';
import * as invitesService from '../invites/invites.service.js';
import { avatarUrl } from '../users/avatar-url.js';
import * as usersRepository from '../users/users.repository.js';
import * as usersService from '../users/users.service.js';
import type { LoginInput, PasswordResetCodeInput, RegisterInput, ResetPasswordInput } from './auth.schemas.js';

type Membership = Awaited<ReturnType<typeof householdsRepository.findActiveMembership>>;

type SessionContext = {
  user: { id: string; name: string; email: string; avatarUrl: string | null; createdAt: Date };
  household: { id: string; name: string; type: 'PERSONAL' | 'FAMILY' } | null;
  role: 'HEAD' | 'MEMBER' | null;
  needsOnboarding: boolean;
};

const invalidCredentials = () => new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
const emailTaken = () => AppError.conflict('An account with this email already exists', { email: 'This email is already registered' });

// Compared against when the email is unknown, so both failure paths take the same time.
const DUMMY_HASH = '$2b$12$GmIJjUL3Q6BtpHzRscbPk.sZ4O1TK4SAEn/yP1iXOTpNjPymVqoxa';

/** What login, register and password reset hand back: the public session, and the version the new cookie must carry. */
type IssuedSession = { session: SessionContext; tokenVersion: number };

function toSessionContext(user: User, membership: Membership): SessionContext {
  return {
    user: { id: user.id, name: user.name, email: user.email, avatarUrl: avatarUrl(user.id, user.avatarKey), createdAt: user.createdAt },
    household: membership?.household ?? null,
    role: membership?.role ?? null,
    needsOnboarding: !membership,
  };
}

export async function register(input: RegisterInput): Promise<IssuedSession> {
  if (await usersRepository.findByEmail(input.email)) throw emailTaken();

  const passwordHash = await hashPassword(input.password);

  try {
    const data = { name: input.name, email: input.email, passwordHash };
    if (!input.inviteToken) {
      const user = await usersRepository.create(data);
      return { session: toSessionContext(user, undefined), tokenVersion: user.tokenVersion };
    }

    // Signing up from an invite: the account and the membership are created together, or neither is.
    const user = await withTransaction(async (tx) => {
      const created = await usersRepository.create(data, tx);
      await invitesService.acceptForNewUser(input.inviteToken!, created, tx);
      return created;
    });
    return { session: toSessionContext(user, await householdsRepository.findActiveMembership(user.id)), tokenVersion: user.tokenVersion };
  } catch (err) {
    // Two signups with the same email at the same moment: the unique index rejects the second.
    if (isUniqueViolation(err, 'users_email_idx')) throw emailTaken();
    throw err;
  }
}

export async function login(input: LoginInput): Promise<IssuedSession> {
  const user = await usersRepository.findByEmail(input.email);
  const passwordOk = await comparePassword(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordOk) throw invalidCredentials();

  const membership = await householdsRepository.findActiveMembership(user.id);
  return { session: toSessionContext(user, membership), tokenVersion: user.tokenVersion };
}

export function sendPasswordResetCode(input: PasswordResetCodeInput) {
  return usersService.sendResetCode(input.email);
}

/** Forgot password: sets the new password, then signs this device in like a login. */
export async function resetPassword(input: ResetPasswordInput): Promise<IssuedSession> {
  const user = await usersService.resetPassword(input);
  return { session: toSessionContext(user, await householdsRepository.findActiveMembership(user.id)), tokenVersion: user.tokenVersion };
}

export async function getSessionContext(userId: string): Promise<SessionContext> {
  const [user, membership] = await Promise.all([
    usersRepository.findById(userId),
    householdsRepository.findActiveMembership(userId),
  ]);
  if (!user) throw AppError.unauthorized();
  return toSessionContext(user, membership);
}

/**
 * Used by requireAuth on every request. Returns null when the user no longer exists, when the token
 * belongs to an older session version (the user logged out), or when it was issued before their last
 * password change (that signs out every other device).
 */
export async function resolveSession(userId: string, issuedAtMs: number, tokenVersion: number): Promise<SessionAuth | null> {
  const [user, membership] = await Promise.all([
    usersRepository.findById(userId),
    householdsRepository.findActiveMembership(userId),
  ]);
  if (!user) return null;
  if (tokenVersion !== user.tokenVersion) return null;
  // Compared to the millisecond, so a session issued in the same second just before the change is signed out too.
  if (user.passwordChangedAt && issuedAtMs < user.passwordChangedAt.getTime()) return null;
  return { userId, householdId: membership?.household.id ?? null, role: membership?.role ?? null, tokenVersion: user.tokenVersion };
}

/**
 * Logout: ends every session of the user, so a copied or stolen cookie stops working too. A missing,
 * invalid or already-revoked token does nothing.
 */
export async function revokeSession(token: unknown): Promise<void> {
  if (typeof token !== 'string' || !token) return;
  const verified = verifySessionToken(token);
  if (verified) await usersRepository.bumpTokenVersion(verified.userId, verified.tokenVersion);
}
