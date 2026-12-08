import { getTokens, removeTokens, saveTokens } from '@services';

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

        if (!response.ok) {
          await removeTokens();
          onUnauthorized?.();
          return null;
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
      } catch {
        // Network/timeout error during refresh: don't wipe tokens for offline users
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
};
