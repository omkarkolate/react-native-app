import { apiClient } from '@api';
import { SignInFormType, SignUpFormType } from './auth.schema';
import {
  CurrentUserResponse,
  RegisterResponse,
  SignInResponse,
  SignOutResponse,
} from './auth.types';

export const signInApi = (payload: SignInFormType) =>
  apiClient<SignInResponse>('/users/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  });

export const signUpApi = (payload: SignUpFormType) =>
  apiClient<RegisterResponse>('/users/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  });

export const getCurrentUserApi = () =>
  apiClient<CurrentUserResponse>('/users/current-user', {
    method: 'GET',
  });

export const signOutApi = () =>
  apiClient<SignOutResponse>('/users/logout', {
    method: 'POST',
  });
