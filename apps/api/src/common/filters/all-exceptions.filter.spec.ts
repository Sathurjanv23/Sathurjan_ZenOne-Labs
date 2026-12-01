import {
  ArgumentsHost,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  const createHost = (requestId = 'req-12345678') => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({
          requestId,
          method: 'GET',
          path: '/health',
        }),
      }),
    } as unknown as ArgumentsHost;

    return { host, status, json };
  };

  it('formats HttpException with validation array into standard envelope', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();

    filter.catch(new BadRequestException(['Title is required']), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid input',
      fieldErrors: { _general: ['Title is required'] },
      requestId: 'req-12345678',
    });
  });

  it('hides internal details on unhandled non-HTTP exceptions', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost('req-abcdef12');

    filter.catch(new Error('sensitive SQL error'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
      requestId: 'req-abcdef12',
    });
  });
});
