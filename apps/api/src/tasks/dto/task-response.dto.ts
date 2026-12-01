import { ApiProperty } from '@nestjs/swagger';
import { TaskStatus } from '../../database/enums';

export class TaskResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Prepare report' })
  title!: string;

  @ApiProperty({ example: 'Draft first version' })
  description!: string;

  @ApiProperty({ enum: TaskStatus, example: TaskStatus.TODO })
  status!: TaskStatus;

  @ApiProperty({ example: '2026-12-05' })
  dueDate!: string;

  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' })
  updatedAt!: string;
}

export class PaginatedTasksResponseDto {
  @ApiProperty({ type: [TaskResponseDto] })
  items!: TaskResponseDto[];

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  limit!: number;

  @ApiProperty({ example: 0 })
  total!: number;

  @ApiProperty({ example: 0 })
  totalPages!: number;
}
