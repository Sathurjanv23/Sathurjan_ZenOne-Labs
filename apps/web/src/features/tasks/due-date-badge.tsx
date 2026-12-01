import { Badge, BadgeVariant } from '@/components/ui/badge';
import { DueDateState, getDueDateBadgeInfo } from '@/lib/date-utils';
import { TaskStatus } from '@/types/api';

const DUE_DATE_VARIANTS: Record<DueDateState, BadgeVariant> = {
  overdue: 'danger',
  due_today: 'warning',
  upcoming: 'info',
  completed: 'success',
  scheduled: 'neutral',
};

export function DueDateBadge({
  dueDate,
  status,
  todayYmd,
}: {
  dueDate: string;
  status: TaskStatus;
  todayYmd?: string;
}) {
  const info = getDueDateBadgeInfo(dueDate, status, todayYmd);
  if (info.state === 'completed' || info.state === 'scheduled') {
    return null;
  }

  return <Badge variant={DUE_DATE_VARIANTS[info.state]}>{info.label}</Badge>;
}
