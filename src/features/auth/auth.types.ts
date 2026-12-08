import type { AuthTokens } from '@services';

export interface AuthContextType {
  accessToken: string | null;
  isLoading: boolean;
  signIn: (tokens: AuthTokens) => Promise<void>;
  signOut: () => Promise<void>;
}

export interface AuthState {
  accessToken: string | null;
  isLoading: boolean;
}

export type AuthAction =
  | { type: 'RESTORE_TOKEN'; accessToken: string | null }
  | { type: 'SIGN_IN'; accessToken: string }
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
