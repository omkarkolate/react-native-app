// Auth store: Zustand.
//
// State and actions live together in one module-level store, outside the React
// tree. Components subscribe with a selector and re-render only when the slice
// they selected changes. No provider is needed to read state; the
// `AuthProvider` here exists only to run startup work and satisfy the contract.

import { ReactNode, useEffect } from 'react';
import { create } from 'zustand';
import {
  clearSession,
  hasStoredSession,
  onSessionRejected,
  persistSession,
  verifySession,
} from '../../auth.session';
import type { AuthContextType } from '../../auth.types';

const useAuthStore = create<AuthContextType>()(set => ({
  status: 'loading',

  signIn: async tokens => {
    await persistSession(tokens);
    set({ status: 'signedIn' });
  },

  signOut: async () => {
    await clearSession();
    set({ status: 'signedOut' });
  },
}));

// A module-level store outlives the component tree; tests reset it.
export const resetAuthStore = () =>
  useAuthStore.setState(useAuthStore.getInitialState(), true);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  useEffect(
    () =>
      onSessionRejected(() => useAuthStore.setState({ status: 'signedOut' })),
    [],
  );

  useEffect(() => {
    let isActive = true;

    const restore = async () => {
      const hasSession = await hasStoredSession();
      if (!isActive) {
        return;
      }
      useAuthStore.setState({ status: hasSession ? 'signedIn' : 'signedOut' });

      if (hasSession && (await verifySession()) === 'rejected' && isActive) {
        useAuthStore.setState({ status: 'signedOut' });
      }
    };

    restore();

    return () => {
      isActive = false;
    };
  }, []);

  return children;
};

// One selector per field. Selecting a new object on every call would make
// Zustand see a change on every render.
export const useAuth = (): AuthContextType => {
  const status = useAuthStore(state => state.status);
  const signIn = useAuthStore(state => state.signIn);
  const signOut = useAuthStore(state => state.signOut);

  return { status, signIn, signOut };
};
