import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskEntity } from '../database/entities/task.entity';
import { TaskStatus } from '../database/enums';
import { CreateTaskDto } from './dto/create-task.dto';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto';
import {
  PaginatedTasksResponseDto,
  TaskResponseDto,
} from './dto/task-response.dto';
import { TaskStatsResponseDto } from './dto/task-stats.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

export function escapeLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function addDaysToYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCalendarTodayYmd(
  timeZone?: string,
  now: Date = new Date(),
): string {
  let resolvedTimeZone = 'UTC';
  const trimmed = timeZone?.trim();
  if (trimmed && trimmed.length > 0 && trimmed.length <= 64) {
    try {
      Intl.DateTimeFormat('en-US', { timeZone: trimmed }).format(now);
      resolvedTimeZone = trimmed;
    } catch {
      resolvedTimeZone = 'UTC';
    }
  }

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: resolvedTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  if (!year || !month || !day) {
    return now.toISOString().slice(0, 10);
  }
  return `${year}-${month}-${day}`;
}

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(TaskEntity)
    private readonly tasksRepository: Repository<TaskEntity>,
  ) {}

  async create(
    ownerId: string,
    dto: CreateTaskDto,
    timeZone?: string,
  ): Promise<TaskResponseDto> {
    const today = getCalendarTodayYmd(timeZone);
    if (dto.dueDate < today) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        fieldErrors: {
          dueDate: ['Due date must be today or a future date.'],
        },
      });
    }

    const task = this.tasksRepository.create({
      ownerId,
      title: dto.title,
      description: dto.description ?? '',
      status: dto.status ?? TaskStatus.TODO,
      dueDate: dto.dueDate,
    });

    const saved = await this.tasksRepository.save(task);
    return this.toResponse(saved);
  }

  async getStats(
    ownerId: string,
    todayInput?: string,
    timeZone?: string,
  ): Promise<TaskStatsResponseDto> {
    const today = todayInput ?? getCalendarTodayYmd(timeZone);
    const upcomingEnd = addDaysToYmd(today, 7);

    const raw = (await this.tasksRepository
      .createQueryBuilder('task')
      .select('COUNT(*)::int', 'total')
      .addSelect(
        `COUNT(*) FILTER (WHERE task.status = :todoStatus)::int`,
        'todo',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE task.status = :inProgressStatus)::int`,
        'inProgress',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE task.status = :completedStatus)::int`,
        'completed',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE task.due_date < :today AND task.status <> :completedStatus)::int`,
        'overdue',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE task.due_date = :today AND task.status <> :completedStatus)::int`,
        'dueToday',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE task.due_date > :today AND task.due_date <= :upcomingEnd AND task.status <> :completedStatus)::int`,
        'upcoming',
      )
      .where('task.ownerId = :ownerId', { ownerId })
      .setParameters({
        todoStatus: TaskStatus.TODO,
        inProgressStatus: TaskStatus.IN_PROGRESS,
        completedStatus: TaskStatus.COMPLETED,
        today,
        upcomingEnd,
      })
      .getRawOne()) as
      | {
          total: number | string;
          todo: number | string;
          inProgress: number | string;
          completed: number | string;
          overdue: number | string;
          dueToday: number | string;
          upcoming: number | string;
        }
      | undefined;

    const total = Number(raw?.total ?? 0);
    const todo = Number(raw?.todo ?? 0);
    const inProgress = Number(raw?.inProgress ?? 0);
    const completed = Number(raw?.completed ?? 0);
    const overdue = Number(raw?.overdue ?? 0);
    const dueToday = Number(raw?.dueToday ?? 0);
    const upcoming = Number(raw?.upcoming ?? 0);
    const completionPercentage =
      total === 0 ? 0 : Math.round((completed / total) * 100);

    return {
      total,
      todo,
      inProgress,
      completed,
      overdue,
      dueToday,
      upcoming,
      completionPercentage,
      today,
    };
  }

  async list(
    ownerId: string,
    query: ListTasksQueryDto,
    timeZone?: string,
  ): Promise<PaginatedTasksResponseDto> {
    if (query.dueFrom && query.dueTo && query.dueFrom > query.dueTo) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        fieldErrors: {
          dueTo: ['dueTo must be on or after dueFrom'],
        },
      });
    }

    const sortColumn =
      query.sort === 'createdAt' ? 'task.createdAt' : 'task.dueDate';
    const orderDirection = query.order.toUpperCase() as 'ASC' | 'DESC';
    const skip = (query.page - 1) * query.limit;

    const qb = this.tasksRepository
      .createQueryBuilder('task')
      .where('task.ownerId = :ownerId', { ownerId });

    if (query.search && query.search.length > 0) {
      const escaped = escapeLikePattern(query.search);
      qb.andWhere(
        `(task.title ILIKE :searchPattern ESCAPE '\\' OR task.description ILIKE :searchPattern ESCAPE '\\')`,
        { searchPattern: `%${escaped}%` },
      );
    }

    if (query.status) {
      qb.andWhere('task.status = :status', { status: query.status });
    }

    if (query.dueFrom) {
      qb.andWhere('task.due_date >= :dueFrom', { dueFrom: query.dueFrom });
    }

    if (query.dueTo) {
      qb.andWhere('task.due_date <= :dueTo', { dueTo: query.dueTo });
    }

    if (query.overdue === true) {
      const today = query.today ?? getCalendarTodayYmd(timeZone);
      qb.andWhere('task.due_date < :today AND task.status <> :completedStatus', {
        today,
        completedStatus: TaskStatus.COMPLETED,
      });
    }

    const [rows, total] = await qb
      .orderBy(sortColumn, orderDirection)
      .addOrderBy('task.id', 'ASC')
      .skip(skip)
      .take(query.limit)
      .getManyAndCount();

    const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

    return {
      items: rows.map((row) => this.toResponse(row)),
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    };
  }

  async findOne(ownerId: string, taskId: string): Promise<TaskResponseDto> {
    const task = await this.tasksRepository.findOne({
      where: { id: taskId, ownerId },
    });

    if (!task) {
      throw new NotFoundException({
        code: 'TASK_NOT_FOUND',
        message: 'Task not found',
      });
    }

    return this.toResponse(task);
  }

  async update(
    ownerId: string,
    taskId: string,
    dto: UpdateTaskDto,
    timeZone?: string,
  ): Promise<TaskResponseDto> {
    const existing = await this.findOne(ownerId, taskId);
    const today = getCalendarTodayYmd(timeZone);
    if (dto.dueDate !== existing.dueDate && dto.dueDate < today) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        fieldErrors: {
          dueDate: ['Due date must be today or a future date.'],
        },
      });
    }

    const result = await this.tasksRepository
      .createQueryBuilder()
      .update(TaskEntity)
      .set({
        title: dto.title,
        description: dto.description,
        status: dto.status,
        dueDate: dto.dueDate,
      })
      .where('id = :taskId AND owner_id = :ownerId', { taskId, ownerId })
      .returning('*')
      .execute();

    if (!result.affected || result.affected === 0) {
      throw new NotFoundException({
        code: 'TASK_NOT_FOUND',
        message: 'Task not found',
      });
    }

    const updatedRow = result.raw[0] as Record<string, unknown>;
    return {
      id: String(updatedRow.id),
      title: String(updatedRow.title),
      description: String(updatedRow.description),
      status: updatedRow.status as TaskStatus,
      dueDate: this.formatDateOnly(updatedRow.due_date),
      createdAt: new Date(updatedRow.created_at as string | Date).toISOString(),
      updatedAt: new Date(updatedRow.updated_at as string | Date).toISOString(),
    };
  }

  async remove(ownerId: string, taskId: string): Promise<void> {
    const result = await this.tasksRepository.delete({
      id: taskId,
      ownerId,
    });

    if (!result.affected || result.affected === 0) {
      throw new NotFoundException({
        code: 'TASK_NOT_FOUND',
        message: 'Task not found',
      });
    }
  }

  private toResponse(task: TaskEntity): TaskResponseDto {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      dueDate: this.formatDateOnly(task.dueDate),
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    };
  }

  private formatDateOnly(value: unknown): string {
    if (typeof value === 'string') {
      return value.slice(0, 10);
    }
    if (value instanceof Date) {
      const year = value.getFullYear();
      const month = String(value.getMonth() + 1).padStart(2, '0');
      const day = String(value.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
    return String(value).slice(0, 10);
  }
}
