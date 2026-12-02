import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUserResponseDto } from '../auth/dto/auth-user-response.dto';
import { SessionAuthGuard } from '../auth/session-auth.guard';
import { OriginGuard } from '../common/guards/origin.guard';
import { NoStoreInterceptor } from '../common/interceptors/no-store.interceptor';
import { CreateTaskDto } from './dto/create-task.dto';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto';
import {
  PaginatedTasksResponseDto,
  TaskResponseDto,
} from './dto/task-response.dto';
import {
  TaskStatsQueryDto,
  TaskStatsResponseDto,
} from './dto/task-stats.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

@ApiTags('Tasks')
@ApiCookieAuth('taskflow_session')
@UseGuards(SessionAuthGuard)
@UseInterceptors(NoStoreInterceptor)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @ApiOperation({
    summary: 'List paginated tasks owned by current user with search & filters',
  })
  @ApiResponse({ status: 200, type: PaginatedTasksResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid filter or pagination query' })
  @ApiResponse({ status: 401, description: 'Unauthenticated' })
  async list(
    @CurrentUser() user: AuthUserResponseDto,
    @Query() query: ListTasksQueryDto,
    @Headers('x-timezone') timeZone?: string,
  ): Promise<PaginatedTasksResponseDto> {
    return this.tasksService.list(user.id, query, timeZone);
  }

  @Get('stats')
  @ApiOperation({
    summary: 'Get aggregate dashboard statistics for current user tasks',
  })
  @ApiResponse({ status: 200, type: TaskStatsResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid today date parameter' })
  @ApiResponse({ status: 401, description: 'Unauthenticated' })
  async stats(
    @CurrentUser() user: AuthUserResponseDto,
    @Query() query: TaskStatsQueryDto,
    @Headers('x-timezone') timeZone?: string,
  ): Promise<TaskStatsResponseDto> {
    return this.tasksService.getStats(user.id, query.today, timeZone);
  }

  @Post()
  @UseGuards(OriginGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a task owned by current user' })
  @ApiHeader({
    name: 'Origin',
    required: true,
    description: 'Must match configured APP_ORIGIN',
  })
  @ApiResponse({ status: 201, type: TaskResponseDto })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthenticated' })
  @ApiResponse({ status: 403, description: 'Invalid or missing Origin header' })
  async create(
    @CurrentUser() user: AuthUserResponseDto,
    @Body() dto: CreateTaskDto,
    @Headers('x-timezone') timeZone?: string,
  ): Promise<TaskResponseDto> {
    return this.tasksService.create(user.id, dto, timeZone);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single owned task by ID' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: TaskResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid UUID' })
  @ApiResponse({ status: 401, description: 'Unauthenticated' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  async findOne(
    @CurrentUser() user: AuthUserResponseDto,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<TaskResponseDto> {
    return this.tasksService.findOne(user.id, id);
  }

  @Put(':id')
  @UseGuards(OriginGuard)
  @ApiOperation({ summary: 'Replace all editable fields of an owned task' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiHeader({
    name: 'Origin',
    required: true,
    description: 'Must match configured APP_ORIGIN',
  })
  @ApiResponse({ status: 200, type: TaskResponseDto })
  @ApiResponse({ status: 400, description: 'Validation error or invalid UUID' })
  @ApiResponse({ status: 401, description: 'Unauthenticated' })
  @ApiResponse({ status: 403, description: 'Invalid or missing Origin header' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  async update(
    @CurrentUser() user: AuthUserResponseDto,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateTaskDto,
    @Headers('x-timezone') timeZone?: string,
  ): Promise<TaskResponseDto> {
    return this.tasksService.update(user.id, id, dto, timeZone);
  }

  @Delete(':id')
  @UseGuards(OriginGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an owned task' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiHeader({
    name: 'Origin',
    required: true,
    description: 'Must match configured APP_ORIGIN',
  })
  @ApiResponse({ status: 204, description: 'Task deleted' })
  @ApiResponse({ status: 400, description: 'Invalid UUID' })
  @ApiResponse({ status: 401, description: 'Unauthenticated' })
  @ApiResponse({ status: 403, description: 'Invalid or missing Origin header' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  async remove(
    @CurrentUser() user: AuthUserResponseDto,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<void> {
    await this.tasksService.remove(user.id, id);
  }
}
