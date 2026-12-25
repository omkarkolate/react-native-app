// HTTP client: Axios.
//
// Behaves exactly like fetch.client.ts (same contract tests), but the
// cross-cutting work is done with interceptors: one attaches the token on the
// way out; one handles 401 refresh and translates errors on the way back.
// Axios also has timeouts and JSON handling built in, which the fetch client
// does by hand.

import axios, {
  AxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from 'axios';
import { config } from '@config';
import { getTokens } from '@services';
import {
  ApiError,
  NetworkError,
  parseFieldErrors,
  TimeoutError,
} from '../api.error';
import type { ApiClient, RequestOptions } from '../api.types';
import { refreshAccessToken } from '../refreshToken';

type AuthConfig = AxiosRequestConfig & {
  skipAuth?: boolean;
  // Set on the one retry after a refresh, so it cannot loop.
  retryToken?: string;
};

// A non-JSON body (an HTML error page, an empty response) becomes null, not a
// raw string that callers would mistake for data.
const parseBody = (body: unknown) => {
  if (typeof body !== 'string') {
    return body ?? null;
  }
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
};

const defaults = {
  baseURL: config.apiBaseUrl,
  timeout: config.requestTimeoutMs,
  // Same reason as `credentials: 'omit'` in the fetch client: keep the native
  // cookie jar out, so the keychain is the only token store.
  withCredentials: false,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  transformResponse: parseBody,
  // Report a timeout as ETIMEDOUT, distinct from an aborted request.
  transitional: { clarifyTimeoutError: true },
};

export const axiosInstance = axios.create(defaults);

// The refresh call uses a bare instance with no interceptors; going through
// `axiosInstance` would let a 401 from refresh trigger another refresh.
export const refreshInstance = axios.create(defaults);

const toTransportError = (error: AxiosError) =>
  error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED'
    ? new TimeoutError()
    : new NetworkError();

// Adapts Axios to the small Response shape that refreshToken.ts expects.
const sendRefreshRequest = async (
  endpoint: string,
  init: RequestInit,
): Promise<Response> => {
  try {
    const response = await refreshInstance.request({
      url: endpoint,
      method: init.method,
      data: init.body,
      // Every status is a result here; refreshToken decides what it means.
      validateStatus: () => true,
    });

    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      json: async () => response.data,
    } as Response;
  } catch (error) {
    throw toTransportError(error as AxiosError);
  }
};

axiosInstance.interceptors.request.use(async request => {
  const { skipAuth, retryToken } = request as InternalAxiosRequestConfig &
    AuthConfig;
  const token =
    retryToken ?? (skipAuth ? null : (await getTokens())?.accessToken ?? null);

  // A header supplied by the caller wins.
  if (token && (retryToken || !request.headers.has('Authorization'))) {
    request.headers.set('Authorization', `Bearer ${token}`);
  }

  return request;
});

axiosInstance.interceptors.response.use(undefined, async (error: unknown) => {
  // Already translated, e.g. by the retried request below.
  if (!axios.isAxiosError(error)) {
    throw error;
  }

  const { response } = error;
  if (!response) {
    throw toTransportError(error);
  }

  const request = error.config as InternalAxiosRequestConfig & AuthConfig;

  if (response.status === 401 && !request.skipAuth && !request.retryToken) {
    const sent = request.headers.get('Authorization');
    const usedToken =
      typeof sent === 'string' ? sent.replace('Bearer ', '') : null;
    const token = await refreshAccessToken(usedToken, sendRefreshRequest);

    if (token) {
      return axiosInstance.request({
        ...request,
        retryToken: token,
      } as AuthConfig);
    }
  }

  const data = response.data as { message?: string; errors?: unknown } | null;

  throw new ApiError(
    response.status,
    data?.message || `Request failed (${response.status})`,
    parseFieldErrors(data?.errors),
  );
});

export const apiClient: ApiClient = async <T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> => {
  const { skipAuth = false, timeoutMs, method, body, headers } = options;

  const response = await axiosInstance.request({
    url: endpoint,
    method,
    data: body,
    headers: headers as Record<string, string> | undefined,
    timeout: timeoutMs ?? config.requestTimeoutMs,
    skipAuth,
  } as AuthConfig);

  return response.data as T;
};
