import {
  CallHandler,
  ExecutionContext,
  NotFoundException,
} from '@nestjs/common';
import { lastValueFrom, throwError } from 'rxjs';
import { LoggingInterceptor } from './logging.interceptor';

describe('LoggingInterceptor', () => {
  it('logs the actual HttpException status code (404) instead of default 200', async () => {
    const interceptor = new LoggingInterceptor();
    const warnSpy = jest
      .spyOn(
        (interceptor as unknown as { logger: { warn: jest.Mock } }).logger,
        'warn',
      )
      .mockImplementation();

    const context = {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          path: '/tasks/missing-id',
          requestId: 'req-404-test',
        }),
        getResponse: () => ({
          statusCode: 200,
        }),
      }),
    } as unknown as ExecutionContext;

    const next: CallHandler = {
      handle: () => throwError(() => new NotFoundException('Task not found')),
    };

    await expect(
      lastValueFrom(interceptor.intercept(context, next)),
    ).rejects.toThrow(NotFoundException);

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy.mock.calls[0][0]).toContain(
      'GET /tasks/missing-id 404',
    );
  });
});
