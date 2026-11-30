import { describe, expect, it } from 'vitest';
import { decorate } from './occurrences.service.js';

type Rows = Parameters<typeof decorate>[0];

const members = [
  { userId: 'head', name: 'Asha', role: 'HEAD' as const },
  { userId: 'kid', name: 'Ravi', role: 'MEMBER' as const },
];

const row = (over: object) =>
  ({ id: 'o1', dueDate: '2026-12-01', status: 'PAID', assigneeId: null, paidBy: null, bill: { remindDaysBefore: 3 }, ...over }) as unknown as Rows[number];

describe('decorate', () => {
  it('marks a payer who has left as a former member (BUG-037)', () => {
    const [result] = decorate([row({ paidBy: { id: 'gone', name: 'Father' } })], members, '2026-11-30');
    expect(result!.paidBy).toEqual({ id: 'gone', name: 'Father', isFormerMember: true });
  });

  it('does not flag a payer who is still in the household', () => {
    const [result] = decorate([row({ paidBy: { id: 'kid', name: 'Ravi' } })], members, '2026-11-30');
    expect(result!.paidBy).toEqual({ id: 'kid', name: 'Ravi', isFormerMember: false });
  });

  it('keeps paidBy null for an unpaid occurrence', () => {
    const [result] = decorate([row({ status: 'UNPAID' })], members, '2026-11-30');
    expect(result!.paidBy).toBeNull();
  });

  it('still adds the status and the responsible person', () => {
    const [result] = decorate([row({ status: 'UNPAID', dueDate: '2026-12-01' })], members, '2026-11-30');
    expect(result).toMatchObject({ displayStatus: 'DUE_SOON', responsibleUserId: 'head', responsibleName: 'Asha', isAssignedToHead: true });
  });

  it('names a removed assignee "Former member"', () => {
    const [result] = decorate([row({ status: 'UNPAID', assigneeId: 'gone' })], members, '2026-11-30');
    expect(result!.responsibleName).toBe('Former member');
  });
});
