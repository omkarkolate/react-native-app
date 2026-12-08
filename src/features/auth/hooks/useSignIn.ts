import { useState } from 'react';
import { signInApi } from '../auth.api';
import { SignInFormType } from '../auth.schema';
import { SignInResponse } from '../auth.types';

type SignInResult =
  | { data: SignInResponse; error: null }
  | { data: null; error: string };

export const useSignIn = () => {
  const [data, setData] = useState<SignInResponse | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutateAsync = async (payload: SignInFormType): Promise<SignInResult> => {
    setIsPending(true);
    setError(null);

    try {
      const response = await signInApi(payload);
      setData(response);
      return { data: response, error: null };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong';
      setError(message);
      return { data: null, error: message };
    } finally {
      setIsPending(false);
    }
  };

  return { signInUser: mutateAsync, data, isPending, error };
};