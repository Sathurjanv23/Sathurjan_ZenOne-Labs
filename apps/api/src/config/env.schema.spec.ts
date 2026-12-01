import { validateEnv } from './env.schema';

describe('validateEnv', () => {
  const validBase = {
    NODE_ENV: 'development',
    PORT: '4000',
    DATABASE_URL: 'postgresql://taskflow:secret@localhost:5432/taskflow',
    APP_ORIGIN: 'http://localhost:3000',
  };

  it('accepts valid configuration and applies defaults', () => {
    const result = validateEnv(validBase);
    expect(result.NODE_ENV).toBe('development');
    expect(result.PORT).toBe(4000);
    expect(result.SWAGGER_ENABLED).toBe(true);
  });

  it('rejects missing DATABASE_URL', () => {
    const { DATABASE_URL: _, ...rest } = validBase;
    expect(() => validateEnv(rest)).toThrow('DATABASE_URL');
  });

  it('rejects APP_ORIGIN with trailing slash', () => {
    expect(() =>
      validateEnv({ ...validBase, APP_ORIGIN: 'http://localhost:3000/' }),
    ).toThrow('APP_ORIGIN');
  });
});
