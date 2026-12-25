// The contract both server-state implementations fulfil. Screens depend on
// this, so they don't know whether TanStack Query is behind it.
import type { ComponentType, ReactNode } from 'react';
import type { FieldErrors } from '@api';
import type { SignInFormType, SignUpFormType } from '../auth.schema';
import type { AuthUser, RegisterResponse, SignInResponse } from '../auth.types';

export type MutationResult<T> =
  | { data: T; error: null }
  | { data: null; error: string; fieldErrors: FieldErrors };

export interface AuthServerState {
  ServerStateProvider: ComponentType<{ children: ReactNode }>;
  useSignIn: () => {
    signInUser: (
      payload: SignInFormType,
    ) => Promise<MutationResult<SignInResponse>>;
    isPending: boolean;
  };
  useSignUp: () => {
    signUp: (
      payload: SignUpFormType,
    ) => Promise<MutationResult<RegisterResponse>>;
    isPending: boolean;
  };
  useCurrentUser: () => {
    user: AuthUser | null;
    isPending: boolean;
    error: string | null;
  };
}
