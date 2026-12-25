// Auth store: React Context + useReducer.
//
// State lives in a reducer inside the provider component and reaches the tree
// through context. No dependency beyond React.

import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useReducer,
} from 'react';
import type { AuthTokens } from '@services';
import {
  clearSession,
  hasStoredSession,
  onSessionRejected,
  persistSession,
  verifySession,
} from '../../auth.session';
import { AuthAction, AuthContextType, AuthState } from '../../auth.types';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const initialState: AuthState = {
  status: 'loading',
};

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'SESSION_RESTORED':
      return { status: action.hasSession ? 'signedIn' : 'signedOut' };
    case 'SIGN_IN':
      return { status: 'signedIn' };
    case 'SIGN_OUT':
      return { status: 'signedOut' };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(
    () => onSessionRejected(() => dispatch({ type: 'SIGN_OUT' })),
    [],
  );

  useEffect(() => {
    let isActive = true;

    const restore = async () => {
      // Optimistic restore: stored tokens are enough to show the app. Startup
      // never waits on the network; the session is verified in the background.
      const hasSession = await hasStoredSession();
      if (!isActive) {
        return;
      }
      dispatch({ type: 'SESSION_RESTORED', hasSession });

      if (hasSession && (await verifySession()) === 'rejected' && isActive) {
        dispatch({ type: 'SIGN_OUT' });
      }
    };

    restore();

    return () => {
      isActive = false;
    };
  }, []);

  const signIn = async (tokens: AuthTokens) => {
    await persistSession(tokens);
    dispatch({ type: 'SIGN_IN' });
  };

  const signOut = async () => {
    await clearSession();
    dispatch({ type: 'SIGN_OUT' });
  };

  return (
    <AuthContext.Provider value={{ status: state.status, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
