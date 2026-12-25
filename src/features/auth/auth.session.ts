// Session rules, independent of any state library.
//
// Every auth store (Context, Zustand, Redux) calls these same functions, so
// the stores differ only in how they hold and expose state. A change to how a
// session is restored, verified or ended is made once, here.

import { ApiError, setUnauthorizedHandler } from '@api';
import { AuthTokens, getTokens, removeTokens, saveTokens } from '@services';
import { getCurrentUserApi, signOutApi } from './auth.api';

// Whether tokens exist on the device. Never throws: storage that can't be
// read is treated as no session, so app startup always reaches a decision.
export const hasStoredSession = async (): Promise<boolean> => {
  try {
    return (await getTokens()) !== null;
  } catch {
    return false;
  }
};

// 'rejected' — the server said the session is invalid (401); tokens are cleared.
// 'unknown'  — offline, timeout or server error; says nothing about the session.
export type SessionCheck = 'valid' | 'rejected' | 'unknown';

export const verifySession = async (): Promise<SessionCheck> => {
  try {
    await getCurrentUserApi();
    return 'valid';
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await removeTokens().catch(() => {});
      return 'rejected';
    }
    return 'unknown';
  }
};

export const persistSession = (tokens: AuthTokens): Promise<void> =>
  saveTokens(tokens);

// Ends the session locally even if the server can't be told (e.g. offline).
export const clearSession = async (): Promise<void> => {
  try {
    await signOutApi();
  } catch {
    // The local sign-out below must still happen.
  }
  await removeTokens();
};

// Called when the API layer finds the session rejected during a token
// refresh. Returns the function that unregisters the handler.
export const onSessionRejected = (handler: () => void): (() => void) => {
  setUnauthorizedHandler(handler);
  return () => setUnauthorizedHandler(null);
};
