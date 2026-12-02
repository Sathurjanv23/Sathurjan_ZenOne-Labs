import { describe, expect, it } from 'vitest';
import { getLocalTodayYmd } from '@/lib/date-utils';
import {
  DUE_DATE_MIN_ERROR,
  createTaskFormSchema,
  isValidCalendarDate,
  registerSchema,
  taskFormSchema,
} from './schemas';

describe('validation schemas', () => {
  it('validates real calendar dates without timezone shifting', () => {
    expect(isValidCalendarDate('2024-02-29')).toBe(true);
    expect(isValidCalendarDate('2026-02-29')).toBe(false);
    expect(isValidCalendarDate('2026-13-01')).toBe(false);
  });

  it('rejects mismatched password confirmation in registerSchema', () => {
    const res = registerSchema.safeParse({
      email: 'user@example.com',
      password: 'valid-password-123',
      confirmPassword: 'different-password-123',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0].path).toContain('confirmPassword');
    }
  });

  it('validates taskFormSchema fields and calendar dueDate', () => {
    const valid = taskFormSchema.safeParse({
      title: '  Write tests  ',
      description: 'Unit and E2E',
      status: 'IN_PROGRESS',
      dueDate: '2026-12-05',
    });
    expect(valid.success).toBe(true);

    const invalidDate = taskFormSchema.safeParse({
      title: 'Bad date',
      description: '',
      status: 'TODO',
      dueDate: '2026-02-29',
    });
    expect(invalidDate.success).toBe(false);
  });

  it('enforces today-or-future due dates on creation and allows unchanged overdue dates on edit', () => {
    const createSchema = createTaskFormSchema({
      getToday: () => '2026-12-31',
    });

    const yesterday = createSchema.safeParse({
      title: 'Yesterday',
      description: '',
      status: 'TODO',
      dueDate: '2026-12-30',
    });
    expect(yesterday.success).toBe(false);
    if (!yesterday.success) {
      expect(yesterday.error.issues[0].message).toBe(DUE_DATE_MIN_ERROR);
    }

    expect(
      createSchema.safeParse({
        title: 'Today year end',
        description: '',
        status: 'TODO',
        dueDate: '2026-12-31',
      }).success,
    ).toBe(true);

    expect(
      createSchema.safeParse({
        title: 'Tomorrow new year',
        description: '',
        status: 'TODO',
        dueDate: '2027-01-01',
      }).success,
    ).toBe(true);

    const editOverdueSchema = createTaskFormSchema({
      initialDueDate: '2026-11-15',
      getToday: () => '2026-12-31',
    });

    expect(
      editOverdueSchema.safeParse({
        title: 'Unchanged overdue date',
        description: '',
        status: 'COMPLETED',
        dueDate: '2026-11-15',
      }).success,
    ).toBe(true);

    const changedToOtherPast = editOverdueSchema.safeParse({
      title: 'Changed past date',
      description: '',
      status: 'TODO',
      dueDate: '2026-11-20',
    });
    expect(changedToOtherPast.success).toBe(false);
    if (!changedToOtherPast.success) {
      expect(changedToOtherPast.error.issues[0].message).toBe(
        DUE_DATE_MIN_ERROR,
      );
    }
  });

  it('aligns Asia/Colombo and America/New_York midnight boundaries with getLocalTodayYmd', () => {
    const beforeColomboMidnight = new Date('2026-12-02T18:29:59.000Z');
    const atColomboMidnight = new Date('2026-12-02T18:30:00.000Z');

    expect(getLocalTodayYmd(beforeColomboMidnight, 'Asia/Colombo')).toBe(
      '2026-12-02',
    );
    expect(getLocalTodayYmd(atColomboMidnight, 'Asia/Colombo')).toBe(
      '2026-12-03',
    );

    const beforeNewYorkMidnight = new Date('2026-12-03T04:59:59.000Z');
    const atNewYorkMidnight = new Date('2026-12-03T05:00:00.000Z');

    expect(getLocalTodayYmd(beforeNewYorkMidnight, 'America/New_York')).toBe(
      '2026-12-02',
    );
    expect(getLocalTodayYmd(atNewYorkMidnight, 'America/New_York')).toBe(
      '2026-12-03',
    );
  });
});
