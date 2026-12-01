import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { UserRole } from '../../database/enums';

export class AdminUsersQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1, maximum: 10000 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 10;

  @ApiPropertyOptional({ maxLength: 100, description: 'Search by email substring' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class AdminStatsResponseDto {
  @ApiProperty({ example: 10 })
  totalUsers!: number;

  @ApiProperty({ example: 9 })
  userCount!: number;

  @ApiProperty({ example: 1 })
  adminCount!: number;

  @ApiProperty({ example: 42 })
  totalTasks!: number;

  @ApiProperty({ example: 15 })
  todoTasks!: number;

  @ApiProperty({ example: 12 })
  inProgressTasks!: number;

  @ApiProperty({ example: 15 })
  completedTasks!: number;
}

export class AdminUserSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'reviewer@example.com' })
  email!: string;

  @ApiProperty({ enum: UserRole, example: UserRole.USER })
  role!: UserRole;

  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' })
  createdAt!: string;
}

export class PaginatedAdminUsersResponseDto {
  @ApiProperty({ type: [AdminUserSummaryDto] })
  items!: AdminUserSummaryDto[];

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  limit!: number;

  @ApiProperty({ example: 1 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPages!: number;
}
