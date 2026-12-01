import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const originHeader = req.headers.origin;
    const expectedOrigin = this.configService.getOrThrow<string>('APP_ORIGIN');

    if (
      typeof originHeader !== 'string' ||
      originHeader === 'null' ||
      originHeader !== expectedOrigin
    ) {
      throw new ForbiddenException({
        code: 'CSRF_ORIGIN_INVALID',
        message: 'Invalid or missing Origin header',
      });
    }

    return true;
  }
}
