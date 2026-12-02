export interface ApiErrorEnvelope {
  statusCode: number;
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
  requestId: string;
}

export class ApiRequestError extends Error {
  public readonly isNetworkError: boolean;

  constructor(
    public readonly statusCode: number,
    public readonly envelope: ApiErrorEnvelope | null,
    options?: { isNetworkError?: boolean; message?: string },
  ) {
    super(
      options?.message ??
        envelope?.message ??
        `Request failed with status ${statusCode}`,
    );
    this.name = 'ApiRequestError';
    this.isNetworkError = options?.isNetworkError ?? false;
  }
}

const DEFAULT_TIMEOUT_MS = 15000;

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  if (init.signal) {
    if (init.signal.aborted) {
      controller.abort();
    } else {
      init.signal.addEventListener('abort', () => controller.abort(), {
        once: true,
      });
    }
  }

  const resolvedTimeZone =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : undefined;

  let response: Response;
  try {
    response = await fetch(`/api${normalizedPath}`, {
      ...init,
      signal: controller.signal,
      credentials: 'include',
      cache: 'no-store',
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(resolvedTimeZone ? { 'X-Timezone': resolvedTimeZone } : {}),
        ...init.headers,
      },
    });
  } catch (error: unknown) {
    clearTimeout(timeoutId);
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiRequestError(0, null, {
        isNetworkError: true,
        message: 'Request timed out or was cancelled. Please try again.',
      });
    }
    throw new ApiRequestError(0, null, {
      isNetworkError: true,
      message: 'Unable to reach the server. Check your connection and retry.',
    });
  } finally {
    clearTimeout(timeoutId);
  }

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
