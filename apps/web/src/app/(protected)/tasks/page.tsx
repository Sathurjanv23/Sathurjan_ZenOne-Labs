import * as React from 'react';
import { TasksWorkspace } from '@/features/tasks/tasks-workspace';

export default function TasksPage() {
  return (
    <React.Suspense fallback={null}>
      <TasksWorkspace />
    </React.Suspense>
  );
}
