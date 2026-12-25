import { getTokens, removeTokens, saveTokens } from '@services';
import { ApiError } from './api.error';

type SendRequest = (endpoint: string, init: RequestInit) => Promise<Response>;

let onUnauthorized: (() => void) | null = null;
let refreshPromise: Promise<string | null> | null = null;

export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

export const refreshAccessToken = async (
  usedToken: string | null,
  sendRequest: SendRequest,
): Promise<string | null> => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const tokens = await getTokens();
        if (tokens?.accessToken && tokens.accessToken !== usedToken) {
          return tokens.accessToken;
        }

        if (!tokens?.refreshToken) {
          await removeTokens();
          onUnauthorized?.();
          return null;
        }

        const response = await sendRequest('/users/refresh-token', {
          method: 'POST',
          body: JSON.stringify({ refreshToken: tokens.refreshToken }),
        });

        // The backend answers every refresh rejection (expired, reused,
        // malformed, user deleted) with 401. Only that ends the session.
        if (response.status === 401) {
          await removeTokens();
          onUnauthorized?.();
          return null;
        }

        // Anything else that isn't a success (429 rate limit, 5xx, a gateway
        // error) says nothing about the session, so keep the tokens and fail
        // this attempt like a network error.
        if (!response.ok) {
          throw new ApiError(
            response.status,
            `Could not refresh session (${response.status})`,
          );
        }

        const data = await response.json().catch(() => null);
        const newAccessToken: string | undefined = data?.data?.accessToken;
        const newRefreshToken: string =
          data?.data?.refreshToken ?? tokens.refreshToken;

        if (!newAccessToken) {
          await removeTokens();
          onUnauthorized?.();
          return null;
        }

        await saveTokens({
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
        });

        return newAccessToken;
      } finally {
        // No catch on purpose. `null` means "the server rejected this session".
        // A network/timeout failure is a different outcome, so it propagates as
        // an error: tokens stay in storage and callers don't mistake being
        // offline for being signed out.
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
};
