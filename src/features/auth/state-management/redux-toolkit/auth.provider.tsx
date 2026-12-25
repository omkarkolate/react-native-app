// Auth store: Redux Toolkit with createAsyncThunk.

import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import type { AuthTokens } from '@services';
import { onSessionRejected } from '../../auth.session';
import type { AuthContextType } from '../../auth.types';
import * as slice from './auth.slice';
import { createAuthStore, useAppDispatch, useAppSelector } from './auth.store';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [store] = useState(createAuthStore);

  useEffect(
    () => onSessionRejected(() => store.dispatch(slice.sessionEnded())),
    [store],
  );

  useEffect(() => {
    store.dispatch(slice.restoreSession());
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
};

export const useAuth = (): AuthContextType => {
  const dispatch = useAppDispatch();
  const status = useAppSelector(state => state.auth.status);

  // `unwrap` turns a rejected thunk back into a thrown error, which is what
  // the contract promises its callers.
  const signIn = useCallback(
    async (tokens: AuthTokens) => {
      await dispatch(slice.signIn(tokens)).unwrap();
    },
    [dispatch],
  );

  const signOut = useCallback(async () => {
    await dispatch(slice.signOut()).unwrap();
  }, [dispatch]);

  return { status, signIn, signOut };
};
