import { getSessionCookieConfig, SESSION_TTL_MS } from './cookie.config';

describe('getSessionCookieConfig', () => {
  it('uses __Host-taskflow_session and Secure=true in production', () => {
    const cfg = getSessionCookieConfig('production');
    expect(cfg.name).toBe('__Host-taskflow_session');
    expect(cfg.options).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_TTL_MS,
    });
    expect(cfg.options.domain).toBeUndefined();
    expect(cfg.clearOptions).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
    });
  });

  it('uses taskflow_session and Secure=false in development/test', () => {
    const devCfg = getSessionCookieConfig('development');
    expect(devCfg.name).toBe('taskflow_session');
    expect(devCfg.options.secure).toBe(false);
    expect(devCfg.options.httpOnly).toBe(true);

    const testCfg = getSessionCookieConfig('test');
    expect(testCfg.name).toBe('taskflow_session');
    expect(testCfg.options.secure).toBe(false);
  });
});
