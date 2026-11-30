import { and, eq, sql } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { users, type NewUser } from '../../db/schema/index.js';
import type { DbClient } from '../../db/types.js';

export async function findByEmail(email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return user;
}

export async function findById(id: string) {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return user;
}

export async function create(data: Pick<NewUser, 'name' | 'email' | 'passwordHash'>, client: DbClient = db) {
  const [user] = await client.insert(users).values(data).returning();
  return user!;
}

export async function updateName(id: string, name: string) {
  const [user] = await db.update(users).set({ name }).where(eq(users.id, id)).returning();
  return user;
}

export async function setAvatarKey(id: string, avatarKey: string | null) {
  const [user] = await db.update(users).set({ avatarKey }).where(eq(users.id, id)).returning();
  return user;
}

export async function updatePassword(id: string, passwordHash: string, changedAt: Date) {
  await db.update(users).set({ passwordHash, passwordChangedAt: changedAt }).where(eq(users.id, id));
}

/**
 * Ends every session of the user. Only bumps when `expectedVersion` is still current, so two logouts
 * at once (or an old token) count once.
 */
export async function bumpTokenVersion(id: string, expectedVersion: number) {
  await db
    .update(users)
    .set({ tokenVersion: sql`${users.tokenVersion} + 1` })
    .where(and(eq(users.id, id), eq(users.tokenVersion, expectedVersion)));
}
