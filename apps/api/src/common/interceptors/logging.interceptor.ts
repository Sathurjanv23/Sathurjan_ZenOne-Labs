import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Response } from 'express';
import { Observable, tap } from 'rxjs';
import { sanitizeString } from '../logging/sanitize-log';
import { RequestWithId } from '../middleware/request-id.middleware';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<RequestWithId>();
    const res = http.getResponse<Response>();
    const startedAt = Date.now();
    const requestId = req.requestId ?? 'unknown';

    return next.handle().pipe(
      tap({
        next: () => {
          const durationMs = Date.now() - startedAt;
          this.logger.log(
            sanitizeString(
              `${req.method} ${req.path} ${res.statusCode} ${durationMs}ms [${requestId}]`,
            ),
          );
        },
        error: () => {
          const durationMs = Date.now() - startedAt;
          this.logger.warn(
            sanitizeString(
              `${req.method} ${req.path} ${res.statusCode} ${durationMs}ms [${requestId}]`,
            ),
          );
        },
      }),
    );
  }
}
