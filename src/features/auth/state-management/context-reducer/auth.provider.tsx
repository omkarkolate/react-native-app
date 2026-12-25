import { createContext, useContext, useEffect, useReducer } from 'react';
import { ApiError, setUnauthorizedHandler } from '@api';
import {
  AuthTokens,
  getTokens,
  removeTokens,
  saveTokens,
} from '@services';
import { getCurrentUserApi, signOutApi } from '../../auth.api';
import { AuthAction, AuthContextType, AuthState } from '../../auth.types';

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

const initialState: AuthState = {
  accessToken: null,
  isLoading: true,
};

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'RESTORE_TOKEN':
      return {
        ...state,
        accessToken: action.accessToken,
        isLoading: false,
      };
    case 'SIGN_IN':
      return {
        ...state,
        accessToken: action.accessToken,
        isLoading: false,
      };
    case 'SIGN_OUT':
      return {
        ...state,
        accessToken: null,
        isLoading: false,
      };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      dispatch({ type: 'SIGN_OUT' });
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    const restoreToken = async () => {
      let tokens: AuthTokens | null = null;

      try {
        tokens = await getTokens();
      } catch {
        // Storage we can't read is the same as no session. Whatever happens,
        // startup must reach a dispatch or the app stays on the splash screen.
      }

      if (!isActive) {
        return;
      }

      if (!tokens) {
        dispatch({ type: 'RESTORE_TOKEN', accessToken: null });
        return;
      }

      // Optimistic restore: stored tokens are enough to show the app. Startup
      // never waits on the network; the session is verified in the background.
      dispatch({ type: 'RESTORE_TOKEN', accessToken: tokens.accessToken });

      try {
        await getCurrentUserApi();
      } catch (error) {
        // Only an explicit rejection from the server ends the session.
        // Offline, timeout and 5xx errors leave the user signed in.
        if (isActive && error instanceof ApiError && error.status === 401) {
          await removeTokens().catch(() => {});
          dispatch({ type: 'SIGN_OUT' });
        }
      }
    };

    restoreToken();

    return () => {
      isActive = false;
    };
  }, []);

  const signIn = async (tokens: AuthTokens) => {
    await saveTokens(tokens);
    dispatch({ type: 'SIGN_IN', accessToken: tokens.accessToken });
  };

  const signOut = async () => {
    try {
      await signOutApi();
    } catch {
      // Proceed with local sign-out even if server logout fails (e.g. offline)
    } finally {
      await removeTokens();
      dispatch({ type: 'SIGN_OUT' });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        accessToken: state.accessToken,
        isLoading: state.isLoading,
        signIn,
        signOut,
      }}
    >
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
