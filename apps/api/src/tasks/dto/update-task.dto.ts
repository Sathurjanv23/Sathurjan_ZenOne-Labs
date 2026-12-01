import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsString, MaxLength, MinLength } from 'class-validator';
import { IsCalendarDate } from '../../common/validators/is-calendar-date.validator';
import { TaskStatus } from '../../database/enums';

export class UpdateTaskDto {
  @ApiProperty({ example: 'Prepare final report', minLength: 1, maxLength: 120 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Title must be a string' })
  @MinLength(1, { message: 'Title is required' })
  @MaxLength(120, { message: 'Title must be at most 120 characters' })
  title!: string;

  @ApiProperty({ example: 'Updated draft', maxLength: 2000 })
  @IsString({ message: 'Description must be a string' })
  @MaxLength(2000, { message: 'Description must be at most 2000 characters' })
  description!: string;

  @ApiProperty({ enum: TaskStatus, example: TaskStatus.IN_PROGRESS })
  @IsEnum(TaskStatus, {
    message: 'Status must be TODO, IN_PROGRESS, or COMPLETED',
  })
  status!: TaskStatus;

  @ApiProperty({ example: '2026-12-06', description: 'Calendar date YYYY-MM-DD' })
  @IsCalendarDate()
  dueDate!: string;
}
