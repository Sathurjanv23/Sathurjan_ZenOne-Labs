import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OriginGuard } from './origin.guard';

describe('OriginGuard', () => {
  const configService = {
    getOrThrow: jest.fn().mockReturnValue('http://localhost:3000'),
  } as unknown as ConfigService;

  const createContext = (origin?: string): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({
          headers: origin !== undefined ? { origin } : {},
        }),
      }),
    }) as unknown as ExecutionContext;

  it('allows exact configured APP_ORIGIN', () => {
    const guard = new OriginGuard(configService);
    expect(guard.canActivate(createContext('http://localhost:3000'))).toBe(true);
  });

  it('rejects missing, null, and mismatched Origin headers', () => {
    const guard = new OriginGuard(configService);
    expect(() => guard.canActivate(createContext(undefined))).toThrow(
      ForbiddenException,
    );
    expect(() => guard.canActivate(createContext('null'))).toThrow(
      ForbiddenException,
    );
    expect(() =>
      guard.canActivate(createContext('https://evil.example.com')),
    ).toThrow(ForbiddenException);
  });
});
