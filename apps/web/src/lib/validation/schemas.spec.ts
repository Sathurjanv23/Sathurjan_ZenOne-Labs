import { describe, expect, it } from 'vitest';
import {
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
});
