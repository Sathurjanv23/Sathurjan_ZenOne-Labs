import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request, Response } from 'express';
import { OriginGuard } from '../common/guards/origin.guard';
import { NoStoreInterceptor } from '../common/interceptors/no-store.interceptor';
import { AuthRateLimitGuard } from './auth-rate-limit.guard';
import { AuthService } from './auth.service';
import { getSessionCookieConfig } from './cookie.config';
import { CurrentUser } from './current-user.decorator';
import { AuthUserResponseDto } from './dto/auth-user-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { SessionAuthGuard } from './session-auth.guard';

@ApiTags('Auth')
@UseInterceptors(NoStoreInterceptor)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Post('register')
  @UseGuards(OriginGuard, AuthRateLimitGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user account' })
  @ApiHeader({
    name: 'Origin',
    required: true,
    description: 'Must match configured APP_ORIGIN',
  })
  @ApiResponse({ status: 201, type: AuthUserResponseDto })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 403, description: 'Invalid or missing Origin header' })
  @ApiResponse({ status: 409, description: 'Email already exists' })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  async register(@Body() dto: RegisterDto): Promise<AuthUserResponseDto> {
    return this.authService.register(dto);
  }

  @Post('login')
  @UseGuards(OriginGuard, AuthRateLimitGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate and issue session cookie' })
  @ApiHeader({
    name: 'Origin',
    required: true,
    description: 'Must match configured APP_ORIGIN',
  })
  @ApiResponse({ status: 200, type: AuthUserResponseDto })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  @ApiResponse({ status: 403, description: 'Invalid or missing Origin header' })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthUserResponseDto> {
    const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');
    const cookieConfig = getSessionCookieConfig(nodeEnv);
    const cookies = req.cookies as Record<string, unknown> | undefined;
    const previousToken =
      typeof cookies?.[cookieConfig.name] === 'string'
        ? (cookies[cookieConfig.name] as string)
        : undefined;
    if (previousToken) {
      await this.authService.logout(previousToken);
    }

    const { user, rawToken } = await this.authService.login(dto);
    res.cookie(cookieConfig.name, rawToken, cookieConfig.options);
    return user;
  }

  @Get('me')
  @UseGuards(SessionAuthGuard)
  @ApiCookieAuth('taskflow_session')
  @ApiOperation({ summary: 'Get current authenticated user' })
  @ApiResponse({ status: 200, type: AuthUserResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthenticated or expired session' })
  me(@CurrentUser() user: AuthUserResponseDto): AuthUserResponseDto {
    return user;
  }

  @Post('logout')
  @UseGuards(OriginGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke current session and clear cookie' })
  @ApiHeader({
    name: 'Origin',
    required: true,
    description: 'Must match configured APP_ORIGIN',
  })
  @ApiResponse({ status: 204, description: 'Logged out (idempotent)' })
  @ApiResponse({ status: 403, description: 'Invalid or missing Origin header' })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');
    const cookieConfig = getSessionCookieConfig(nodeEnv);
    const cookies = req.cookies as Record<string, unknown> | undefined;
    const rawToken =
      typeof cookies?.[cookieConfig.name] === 'string'
        ? (cookies[cookieConfig.name] as string)
        : undefined;

    await this.authService.logout(rawToken);
    res.clearCookie(cookieConfig.name, cookieConfig.clearOptions);
  }
}
