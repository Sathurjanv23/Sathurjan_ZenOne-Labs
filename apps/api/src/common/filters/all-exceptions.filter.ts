import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { sanitizeString } from '../logging/sanitize-log';
import { RequestWithId } from '../middleware/request-id.middleware';

export interface ErrorEnvelope {
  statusCode: number;
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
  requestId: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<RequestWithId>();
    const requestId = req.requestId ?? 'unknown';

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'An unexpected error occurred';
    let fieldErrors: Record<string, string[]> | undefined;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const response = exception.getResponse();

      if (typeof response === 'string') {
        message = response;
        code = this.mapStatusToCode(statusCode);
      } else if (typeof response === 'object' && response !== null) {
        const body = response as Record<string, unknown>;
        code =
          typeof body.code === 'string'
            ? body.code
            : this.mapStatusToCode(statusCode);

        if (typeof body.fieldErrors === 'object' && body.fieldErrors !== null) {
          fieldErrors = body.fieldErrors as Record<string, string[]>;
        }

        if (Array.isArray(body.message)) {
          message = 'Invalid input';
          code = 'VALIDATION_ERROR';
          fieldErrors = fieldErrors ?? { _general: body.message.map(String) };
        } else if (typeof body.message === 'string') {
          message = body.message;
        } else {
          message = exception.message;
        }
      }
    } else if (this.isPayloadTooLarge(exception)) {
      statusCode = HttpStatus.PAYLOAD_TOO_LARGE;
      code = 'PAYLOAD_TOO_LARGE';
      message = 'Request payload exceeds maximum allowed size';
    } else {
      const errorDetail =
        exception instanceof Error
          ? sanitizeString(exception.message)
          : 'Unknown non-Error exception';
      this.logger.error(
        `Unhandled exception [${requestId}] ${req.method} ${req.path}: ${errorDetail}`,
      );
    }

    const envelope: ErrorEnvelope = {
      statusCode,
      code,
      message,
      ...(fieldErrors ? { fieldErrors } : {}),
      requestId,
    };

    res.status(statusCode).json(envelope);
  }

  private mapStatusToCode(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'VALIDATION_ERROR';
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHORIZED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      case HttpStatus.PAYLOAD_TOO_LARGE:
        return 'PAYLOAD_TOO_LARGE';
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'RATE_LIMITED';
      case HttpStatus.SERVICE_UNAVAILABLE:
        return 'SERVICE_UNAVAILABLE';
      default:
        return 'INTERNAL_SERVER_ERROR';
    }
  }

  private isPayloadTooLarge(exception: unknown): boolean {
    if (typeof exception !== 'object' || exception === null) {
      return false;
    }
    const candidate = exception as { status?: unknown; type?: unknown };
    return (
      candidate.status === HttpStatus.PAYLOAD_TOO_LARGE ||
      candidate.type === 'entity.too.large'
    );
  }
}
