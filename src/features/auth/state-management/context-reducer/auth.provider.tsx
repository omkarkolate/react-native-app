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
    const restoreToken = async () => {
      const tokens = await getTokens();

      if (!tokens?.accessToken) {
        dispatch({ type: 'RESTORE_TOKEN', accessToken: null });
        return;
      }

      try {
        await getCurrentUserApi();
        const latestTokens = await getTokens();
        dispatch({
          type: 'RESTORE_TOKEN',
          accessToken: latestTokens?.accessToken ?? tokens.accessToken,
        });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          await removeTokens();
          dispatch({ type: 'RESTORE_TOKEN', accessToken: null });
          return;
        }

        // Keep token on transient/offline errors so users aren't logged out offline
        dispatch({ type: 'RESTORE_TOKEN', accessToken: tokens.accessToken });
      }
    };

    restoreToken();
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
