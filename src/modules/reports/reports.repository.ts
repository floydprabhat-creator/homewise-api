import { and, desc, eq, gte, lt, sql } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { categories, householdMembers, transactions, users } from '../../db/schema/index.js';

// `from` inclusive, `to` exclusive: the 1st of the first month and the 1st of the month after the last.
const inRange = (householdId: string, from: string, to: string) =>
  and(eq(transactions.householdId, householdId), gte(transactions.date, from), lt(transactions.date, to));

const total = sql<string>`coalesce(sum(${transactions.amount}), 0)::numeric(12,2)::text`;

/** Spent per person who recorded it, largest first. Members who have left are flagged, not dropped. */
export function sumByMember(householdId: string, from: string, to: string) {
  return db
    .select({
      userId: users.id,
      name: users.name,
      isFormerMember: sql<boolean>`${householdMembers.id} is null`.mapWith(Boolean),
      spent: total,
    })
    .from(transactions)
    .innerJoin(users, eq(users.id, transactions.recordedBy))
    .leftJoin(
      householdMembers,
      and(
        eq(householdMembers.householdId, transactions.householdId),
        eq(householdMembers.userId, transactions.recordedBy),
        eq(householdMembers.status, 'ACTIVE'),
      ),
    )
    .where(inRange(householdId, from, to))
    .groupBy(users.id, users.name, householdMembers.id)
    .orderBy(desc(sql`sum(${transactions.amount})`), users.name);
}

/** Spent per month and bucket; months or buckets without spending are missing from the result. */
export function sumByMonthAndBucket(householdId: string, from: string, to: string) {
  const month = sql<string>`to_char(${transactions.date}, 'YYYY-MM')`;
  return db
    .select({ month, bucket: categories.bucket, spent: total })
    .from(transactions)
    .innerJoin(categories, eq(categories.id, transactions.categoryId))
    .where(inRange(householdId, from, to))
    .groupBy(month, categories.bucket)
    .orderBy(month);
}
