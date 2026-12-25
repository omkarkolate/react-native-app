import { getTokens } from '@services';
import { ApiError, parseFieldErrors } from './api.error';
import { refreshAccessToken } from './refreshToken';

const BASE_URL =
  'https://prod-main-api-704464-00tre1p1erm.compute.instacloud-edge.com/api/v1';

const DEFAULT_TIMEOUT_MS = 15000;

export type RequestOptions = RequestInit & {
  skipAuth?: boolean;
  timeoutMs?: number;
};

const fetchWithTimeout = async (
  endpoint: string,
  init: RequestInit,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<Response> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(`${BASE_URL}${endpoint}`, {
      // The backend also sets auth cookies and prefers them over the
      // Authorization header. 'omit' keeps the native cookie jar out of it, so
      // the keychain stays the only place tokens live and the header the only
      // way they are sent.
      credentials: 'omit',
      ...init,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...init.headers,
      },
    });
  } finally {
    clearTimeout(timer);
  }
};

export const apiClient = async <T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> => {
  const {
    skipAuth = false,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers,
    ...rest
  } = options;

  const executeRequest = async (
    overrideToken?: string,
  ): Promise<{ response: Response; usedToken: string | null }> => {
    const authToken =
      overrideToken ??
      (skipAuth ? null : (await getTokens())?.accessToken ?? null);

    const response = await fetchWithTimeout(
      endpoint,
      {
        ...rest,
        headers: {
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          ...headers,
        },
      },
      timeoutMs,
    );

    return { response, usedToken: authToken };
  };

  try {
    let { response, usedToken } = await executeRequest();

    if (response.status === 401 && !skipAuth) {
      const refreshedToken = await refreshAccessToken(
        usedToken,
        fetchWithTimeout,
      );
      if (refreshedToken) {
        ({ response } = await executeRequest(refreshedToken));
      }
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new ApiError(
        response.status,
        data?.message || `Request failed (${response.status})`,
        parseFieldErrors(data?.errors),
      );
    }

    return data as T;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }

    throw error;
  }
};
