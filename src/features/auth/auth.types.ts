export interface AuthContextType {
  accessToken: string | null;
  signIn: (token: string) => void;
  signOut: () => void;
}

export interface AuthState {
  accessToken: string | null;
}

export type AuthAction =
  | { type: 'SIGN_IN'; accessToken: string }
  | { type: 'SIGN_OUT' };
