import { Badge, BadgeVariant } from '@/components/ui/badge';
import { TASK_STATUS_LABELS, TaskStatus } from '@/types/api';

const STATUS_VARIANTS: Record<TaskStatus, BadgeVariant> = {
  TODO: 'neutral',
  IN_PROGRESS: 'info',
  COMPLETED: 'success',
};

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return (
    <Badge variant={STATUS_VARIANTS[status]}>
      {TASK_STATUS_LABELS[status]}
    </Badge>
  );
}
