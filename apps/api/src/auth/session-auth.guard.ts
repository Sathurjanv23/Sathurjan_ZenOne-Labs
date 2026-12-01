import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { getSessionCookieConfig } from './cookie.config';
import { AuthUserResponseDto } from './dto/auth-user-response.dto';

export interface AuthenticatedRequest extends Request {
  user?: AuthUserResponseDto;
}

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');
    const { name: cookieName } = getSessionCookieConfig(nodeEnv);

    const cookies = req.cookies as Record<string, unknown> | undefined;
    const rawToken = cookies?.[cookieName];

    if (typeof rawToken !== 'string' || !rawToken) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const user = await this.authService.validateSession(rawToken);
    if (!user) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Session is invalid or expired',
      });
    }

    req.user = user;
    return true;
  }
}
