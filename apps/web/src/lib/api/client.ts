export interface ApiErrorEnvelope {
  statusCode: number;
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
  requestId: string;
}

export class ApiRequestError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly envelope: ApiErrorEnvelope | null,
  ) {
    super(envelope?.message ?? `Request failed with status ${statusCode}`);
    this.name = 'ApiRequestError';
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`/api${normalizedPath}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });

  if (!response.ok) {
    let envelope: ApiErrorEnvelope | null = null;
    try {
      envelope = (await response.json()) as ApiErrorEnvelope;
    } catch {
      envelope = null;
    }
    throw new ApiRequestError(response.status, envelope);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
