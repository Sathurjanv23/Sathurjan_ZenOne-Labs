import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { IsCalendarDate } from '../../common/validators/is-calendar-date.validator';

export class TaskStatsQueryDto {
  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Client local calendar date YYYY-MM-DD (defaults to server UTC date)',
  })
  @IsOptional()
  @IsCalendarDate()
  today?: string;
}

export class TaskStatsResponseDto {
  @ApiProperty({ example: 10 })
  total!: number;

  @ApiProperty({ example: 4 })
  todo!: number;

  @ApiProperty({ example: 3 })
  inProgress!: number;

  @ApiProperty({ example: 3 })
  completed!: number;

  @ApiProperty({ example: 1 })
  overdue!: number;

  @ApiProperty({ example: 2 })
  dueToday!: number;

  @ApiProperty({ example: 3, description: 'Incomplete tasks due in the next 7 calendar days' })
  upcoming!: number;

  @ApiProperty({ example: 30, description: 'Completion percentage 0–100' })
  completionPercentage!: number;

  @ApiProperty({ example: '2026-12-01' })
  today!: string;
}
