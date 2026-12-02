import * as React from 'react';
import { KanbanBoard } from '@/features/board/kanban-board';

export default function BoardPage() {
  return (
    <React.Suspense fallback={null}>
      <KanbanBoard />
    </React.Suspense>
  );
}
