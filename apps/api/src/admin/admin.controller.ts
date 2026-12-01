import {
  Controller,
  Get,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SessionAuthGuard } from '../auth/session-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { NoStoreInterceptor } from '../common/interceptors/no-store.interceptor';
import { UserRole } from '../database/enums';
import { AdminService } from './admin.service';
import {
  AdminStatsResponseDto,
  AdminUsersQueryDto,
  PaginatedAdminUsersResponseDto,
} from './dto/admin.dto';

@ApiTags('Admin')
@ApiCookieAuth('taskflow_session')
@UseGuards(SessionAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@UseInterceptors(NoStoreInterceptor)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get aggregate platform statistics (ADMIN only)' })
  @ApiResponse({ status: 200, type: AdminStatsResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthenticated' })
  @ApiResponse({ status: 403, description: 'Forbidden — ADMIN role required' })
  async stats(): Promise<AdminStatsResponseDto> {
    return this.adminService.getStats();
  }

  @Get('users')
  @ApiOperation({
    summary: 'List paginated user overview without sensitive fields (ADMIN only)',
  })
  @ApiResponse({ status: 200, type: PaginatedAdminUsersResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthenticated' })
  @ApiResponse({ status: 403, description: 'Forbidden — ADMIN role required' })
  async users(
    @Query() query: AdminUsersQueryDto,
  ): Promise<PaginatedAdminUsersResponseDto> {
    return this.adminService.listUsers(query);
  }
}
