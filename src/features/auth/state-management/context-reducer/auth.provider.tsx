import { createContext, useContext, useReducer } from 'react';
import { AuthAction, AuthContextType, AuthState } from '../../auth.types';

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

const initialState: AuthState = { accessToken: null };

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'SIGN_IN':
      return { ...state, accessToken: action.accessToken };
    case 'SIGN_OUT':
      return { ...initialState };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  const signIn = (token: string) =>
    dispatch({ type: 'SIGN_IN', accessToken: token });

  const signOut = () => dispatch({ type: 'SIGN_OUT' });

  return (
    <AuthContext.Provider
      value={{ accessToken: state.accessToken, signIn, signOut }}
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
