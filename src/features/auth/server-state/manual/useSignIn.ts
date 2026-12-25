// Hand-written mutation: pending and error state tracked with useState.
import { useState } from 'react';
import { signInApi } from '../../auth.api';
import type { SignInFormType } from '../../auth.schema';
import type { SignInResponse } from '../../auth.types';
import type { MutationResult } from '../server-state.types';
import { toFailure } from '../to-error';

export const useSignIn = () => {
  const [data, setData] = useState<SignInResponse | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutateAsync = async (
    payload: SignInFormType,
  ): Promise<MutationResult<SignInResponse>> => {
    setIsPending(true);
    setError(null);

    try {
      const response = await signInApi(payload);
      setData(response);
      return { data: response, error: null };
    } catch (err) {
      const failure = toFailure(err);
      setError(failure.error);
      return failure;
    } finally {
      setIsPending(false);
    }
  };

  return { signInUser: mutateAsync, data, isPending, error };
};
