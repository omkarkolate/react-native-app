import { useState } from 'react';
import { ApiError, FieldErrors } from '@api';
import { signUpApi } from '../auth.api';
import { SignUpFormType } from '../auth.schema';
import { RegisterResponse } from '../auth.types';

type SignUpResult =
  | { data: RegisterResponse; error: null }
  | { data: null; error: string; fieldErrors: FieldErrors };

export const useSignUp = () => {
  const [data, setData] = useState<RegisterResponse | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutateAsync = async (
    payload: SignUpFormType,
  ): Promise<SignUpResult> => {
    setIsPending(true);
    setError(null);

    try {
      const response = await signUpApi(payload);
      setData(response);
      return { data: response, error: null };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong';
      setError(message);
      const fieldErrors = err instanceof ApiError ? err.fieldErrors : {};
      return { data: null, error: message, fieldErrors };
    } finally {
      setIsPending(false);
    }
  };

  return { signUp: mutateAsync, data, isPending, error };
};
