import type { ComponentType, ReactNode } from 'react';
import type { AuthTokens } from '@services';

// The session is in exactly one of these states. A single status (instead of
// `isLoading` plus a token copy) makes impossible combinations unrepresentable
// and keeps the tokens themselves in one place: the keychain.
export type AuthStatus = 'loading' | 'signedIn' | 'signedOut';

export interface AuthContextType {
  status: AuthStatus;
  signIn: (tokens: AuthTokens) => Promise<void>;
  signOut: () => Promise<void>;
}

// The contract every auth store implementation fulfils. Anything outside
// `state-management/` depends only on this, never on a specific library.
export interface AuthStore {
  AuthProvider: ComponentType<{ children: ReactNode }>;
  useAuth: () => AuthContextType;
}

export interface AuthState {
  status: AuthStatus;
}

export type AuthAction =
  | { type: 'SESSION_RESTORED'; hasSession: boolean }
  | { type: 'SIGN_IN' }
  | { type: 'SIGN_OUT' };

export interface AuthUser {
  _id: string;
  avatar: {
    url: string;
    localPath: string;
    _id: string;
  };
  username: string;
  email: string;
  role: string;
  loginType: string;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface RegisterResponse {
  statusCode: number;
  data: {
    user: AuthUser;
  };
  message: string;
  success: boolean;
}

export interface SignInResponse {
  statusCode: number;
  data: {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
  };
  message: string;
  success: boolean;
}

export interface CurrentUserResponse {
  statusCode: number;
  data: AuthUser;
  message: string;
  success: boolean;
}

export interface SignOutResponse {
  statusCode: number;
  data: Record<string, never>;
  message: string;
  success: boolean;
}
