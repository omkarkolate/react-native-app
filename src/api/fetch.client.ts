import { config } from '@config';
import { getTokens } from '@services';
import {
  ApiError,
  NetworkError,
  parseFieldErrors,
  TimeoutError,
} from './api.error';
import { refreshAccessToken } from './refreshToken';

const DEFAULT_TIMEOUT_MS = config.requestTimeoutMs;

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
    return await fetch(`${config.apiBaseUrl}${endpoint}`, {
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
  } catch (error) {
    // fetch rejects only when no response arrived. Translate its two causes
    // into typed errors here, so every caller (including token refresh) can
    // tell "timed out" from "unreachable" without inspecting messages.
    if (error instanceof Error && error.name === 'AbortError') {
      throw new TimeoutError();
    }

    throw new NetworkError();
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
};
