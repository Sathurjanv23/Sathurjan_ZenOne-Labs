import { z } from 'zod';
import { getLocalTodayYmd } from '@/lib/date-utils';

export const DUE_DATE_MIN_ERROR = 'Due date must be today or a future date.';

export function isValidCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Email is required')
    .max(254, 'Email must be at most 254 characters')
    .email('Enter a valid email address'),
  password: z
    .string()
    .min(1, 'Password is required')
    .max(128, 'Password must be at most 128 characters'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Email is required')
      .max(254, 'Email must be at most 254 characters')
      .email('Enter a valid email address'),
    password: z
      .string()
      .min(12, 'Password must be at least 12 characters')
      .max(128, 'Password must be at most 128 characters'),
    confirmPassword: z
      .string()
      .min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(120, 'Title must be at most 120 characters'),
  description: z
    .string()
    .max(2000, 'Description must be at most 2000 characters'),
  status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']),
  dueDate: z
    .string()
    .refine(isValidCalendarDate, 'Enter a valid calendar date (YYYY-MM-DD)'),
});

export function createTaskFormSchema(options?: {
  initialDueDate?: string | null;
  getToday?: () => string;
}) {
  const initialDueDate = options?.initialDueDate ?? null;
  const getToday = options?.getToday ?? getLocalTodayYmd;

  return taskFormSchema.superRefine((data, ctx) => {
    if (!isValidCalendarDate(data.dueDate)) {
      return;
    }
    if (initialDueDate && data.dueDate === initialDueDate) {
      return;
    }
    if (data.dueDate < getToday()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dueDate'],
        message: DUE_DATE_MIN_ERROR,
      });
    }
  });
}

export type TaskFormValues = z.infer<typeof taskFormSchema>;
