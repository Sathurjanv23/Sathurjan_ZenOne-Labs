import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';

interface RateBucket {
  count: number;
  resetAt: number;
}

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, RateBucket>();
  private readonly maxKeys = 10000;

  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    const maxAttempts = Number(
      this.configService.get<number>('AUTH_RATE_LIMIT_MAX') ??
        process.env.AUTH_RATE_LIMIT_MAX ??
        10,
    );
    const windowMs = Number(
      this.configService.get<number>('AUTH_RATE_LIMIT_WINDOW_MS') ??
        process.env.AUTH_RATE_LIMIT_WINDOW_MS ??
        60000,
    );

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const rawEmail =
      typeof (req.body as Record<string, unknown> | undefined)?.email ===
      'string'
        ? ((req.body as Record<string, unknown>).email as string)
            .trim()
            .toLowerCase()
        : '';
    const key = `${req.path}:${ip}:${rawEmail}`;
    const now = Date.now();

    const existing = this.buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      this.evictIfNeeded(now);
      this.buckets.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }

    if (existing.count >= maxAttempts) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000),
      );
      res.setHeader('Retry-After', String(retryAfterSeconds));
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Please try again later.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    existing.count += 1;
    return true;
  }

  reset(): void {
    this.buckets.clear();
  }

  private evictIfNeeded(now: number): void {
    if (this.buckets.size < this.maxKeys) {
      return;
    }
    for (const [k, bucket] of this.buckets.entries()) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(k);
      }
    }
    if (this.buckets.size >= this.maxKeys) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey !== undefined) {
        this.buckets.delete(oldestKey);
      }
    }
  }
}
