const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'password_hash',
  'cookie',
  'set-cookie',
  'authorization',
  'token',
  'tokenhash',
  'token_hash',
  'database_url',
  'direct_url',
]);

const POSTGRES_URL_REGEX = /postgres(?:ql)?:\/\/[^\s'"]+/gi;

export function sanitizeString(input: string): string {
  return input.replace(POSTGRES_URL_REGEX, 'postgresql://[REDACTED]');
}

export function sanitizeObject<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'string') {
    return sanitizeString(value) as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeObject(item)) as T;
  }

  if (typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        result[key] = '[REDACTED]';
      } else {
        result[key] = sanitizeObject(val);
      }
    }
    return result as T;
  }

  return value;
}
