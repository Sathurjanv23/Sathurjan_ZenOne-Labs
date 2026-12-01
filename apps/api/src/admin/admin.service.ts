import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskEntity } from '../database/entities/task.entity';
import { UserEntity } from '../database/entities/user.entity';
import { TaskStatus, UserRole } from '../database/enums';
import { escapeLikePattern } from '../tasks/tasks.service';
import {
  AdminStatsResponseDto,
  AdminUsersQueryDto,
  PaginatedAdminUsersResponseDto,
} from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
    @InjectRepository(TaskEntity)
    private readonly tasksRepository: Repository<TaskEntity>,
  ) {}

  async getStats(): Promise<AdminStatsResponseDto> {
    const [userRaw, taskRaw] = await Promise.all([
      this.usersRepository
        .createQueryBuilder('user')
        .select('COUNT(*)::int', 'totalUsers')
        .addSelect(
          `COUNT(*) FILTER (WHERE user.role = :userRole)::int`,
          'userCount',
        )
        .addSelect(
          `COUNT(*) FILTER (WHERE user.role = :adminRole)::int`,
          'adminCount',
        )
        .setParameters({
          userRole: UserRole.USER,
          adminRole: UserRole.ADMIN,
        })
        .getRawOne() as Promise<
        | {
            totalUsers: number | string;
            userCount: number | string;
            adminCount: number | string;
          }
        | undefined
      >,
      this.tasksRepository
        .createQueryBuilder('task')
        .select('COUNT(*)::int', 'totalTasks')
        .addSelect(
          `COUNT(*) FILTER (WHERE task.status = :todoStatus)::int`,
          'todoTasks',
        )
        .addSelect(
          `COUNT(*) FILTER (WHERE task.status = :inProgressStatus)::int`,
          'inProgressTasks',
        )
        .addSelect(
          `COUNT(*) FILTER (WHERE task.status = :completedStatus)::int`,
          'completedTasks',
        )
        .setParameters({
          todoStatus: TaskStatus.TODO,
          inProgressStatus: TaskStatus.IN_PROGRESS,
          completedStatus: TaskStatus.COMPLETED,
        })
        .getRawOne() as Promise<
        | {
            totalTasks: number | string;
            todoTasks: number | string;
            inProgressTasks: number | string;
            completedTasks: number | string;
          }
        | undefined
      >,
    ]);

    return {
      totalUsers: Number(userRaw?.totalUsers ?? 0),
      userCount: Number(userRaw?.userCount ?? 0),
      adminCount: Number(userRaw?.adminCount ?? 0),
      totalTasks: Number(taskRaw?.totalTasks ?? 0),
      todoTasks: Number(taskRaw?.todoTasks ?? 0),
      inProgressTasks: Number(taskRaw?.inProgressTasks ?? 0),
      completedTasks: Number(taskRaw?.completedTasks ?? 0),
    };
  }

  async listUsers(
    query: AdminUsersQueryDto,
  ): Promise<PaginatedAdminUsersResponseDto> {
    const skip = (query.page - 1) * query.limit;
    const qb = this.usersRepository
      .createQueryBuilder('user')
      .select(['user.id', 'user.email', 'user.role', 'user.createdAt']);

    if (query.search && query.search.length > 0) {
      const escaped = escapeLikePattern(query.search);
      qb.where(`user.email ILIKE :pattern ESCAPE '\\'`, {
        pattern: `%${escaped}%`,
      });
    }

    const [rows, total] = await qb
      .orderBy('user.createdAt', 'DESC')
      .addOrderBy('user.id', 'ASC')
      .skip(skip)
      .take(query.limit)
      .getManyAndCount();

    const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

    return {
      items: rows.map((u) => ({
        id: u.id,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt.toISOString(),
      })),
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    };
  }
}
