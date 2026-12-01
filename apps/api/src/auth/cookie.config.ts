import { CookieOptions } from 'express';

export const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const SESSION_MAX_AGE_SECONDS = 86400;

export interface SessionCookieConfig {
  name: string;
  options: CookieOptions;
  clearOptions: CookieOptions;
}

export function getSessionCookieConfig(nodeEnv: string): SessionCookieConfig {
  const isProduction = nodeEnv === 'production';
  const name = isProduction ? '__Host-taskflow_session' : 'taskflow_session';

  const baseOptions: CookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  };

  return {
    name,
    options: {
      ...baseOptions,
      maxAge: SESSION_TTL_MS,
    },
    clearOptions: baseOptions,
  };
}
