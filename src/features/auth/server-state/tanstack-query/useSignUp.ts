// TanStack Query mutation: pending state comes from the library.
import { useMutation } from '@tanstack/react-query';
import { signUpApi } from '../../auth.api';
import type { SignUpFormType } from '../../auth.schema';
import type { RegisterResponse } from '../../auth.types';
import type { MutationResult } from '../server-state.types';
import { toFailure } from '../to-error';

export const useSignUp = () => {
  const mutation = useMutation({ mutationFn: signUpApi });

  const signUp = async (
    payload: SignUpFormType,
  ): Promise<MutationResult<RegisterResponse>> => {
    try {
      return { data: await mutation.mutateAsync(payload), error: null };
    } catch (error) {
      return toFailure(error);
    }
  };

  return { signUp, isPending: mutation.isPending };
};
