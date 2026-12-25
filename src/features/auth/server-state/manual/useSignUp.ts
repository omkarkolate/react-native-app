// Hand-written mutation: pending and error state tracked with useState.
import { useState } from 'react';
import { signUpApi } from '../../auth.api';
import type { SignUpFormType } from '../../auth.schema';
import type { RegisterResponse } from '../../auth.types';
import type { MutationResult } from '../server-state.types';
import { toFailure } from '../to-error';

export const useSignUp = () => {
  const [data, setData] = useState<RegisterResponse | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutateAsync = async (
    payload: SignUpFormType,
  ): Promise<MutationResult<RegisterResponse>> => {
    setIsPending(true);
    setError(null);

    try {
      const response = await signUpApi(payload);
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

  return { signUp: mutateAsync, data, isPending, error };
};
