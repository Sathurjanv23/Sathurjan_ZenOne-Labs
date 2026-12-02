import { TaskStatus } from '@/types/api';

export type DueDateState =
  | 'completed'
  | 'overdue'
  | 'due_today'
  | 'upcoming'
  | 'scheduled';

export interface DueDateBadgeInfo {
  state: DueDateState;
  label: string;
}

export function getLocalTodayYmd(
  now: Date = new Date(),
  timeZone?: string,
): string {
  if (timeZone && timeZone.trim().length > 0) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timeZone.trim(),
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(now);
      const year = parts.find((p) => p.type === 'year')?.value;
      const month = parts.find((p) => p.type === 'month')?.value;
      const day = parts.find((p) => p.type === 'day')?.value;
      if (year && month && day) {
        return `${year}-${month}-${day}`;
      }
    } catch {
      // Fall back to runtime local calendar date when an invalid timezone is passed.
    }
  }

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function getDueDateBadgeInfo(
  dueDate: string,
  status: TaskStatus,
  todayYmd: string = getLocalTodayYmd(),
): DueDateBadgeInfo {
  if (status === 'COMPLETED') {
    return { state: 'completed', label: 'Completed' };
  }
  if (dueDate < todayYmd) {
    return { state: 'overdue', label: 'Overdue' };
  }
  if (dueDate === todayYmd) {
    return { state: 'due_today', label: 'Due Today' };
  }
  const upcomingLimit = addDaysToYmd(todayYmd, 7);
  if (dueDate <= upcomingLimit) {
    return { state: 'upcoming', label: 'Upcoming' };
  }
  return { state: 'scheduled', label: 'Scheduled' };
}
