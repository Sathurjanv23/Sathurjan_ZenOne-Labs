import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthUserResponseDto } from './dto/auth-user-response.dto';
import { AuthenticatedRequest } from './session-auth.guard';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUserResponseDto => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.user) {
      throw new Error('CurrentUser decorator used without SessionAuthGuard');
    }
    return req.user;
  },
);
