// TanStack Query mutation: pending state comes from the library.
import { useMutation } from '@tanstack/react-query';
import { signInApi } from '../../auth.api';
import type { SignInFormType } from '../../auth.schema';
import type { SignInResponse } from '../../auth.types';
import type { MutationResult } from '../server-state.types';
import { toFailure } from '../to-error';

export const useSignIn = () => {
  const mutation = useMutation({ mutationFn: signInApi });

  const signInUser = async (
    payload: SignInFormType,
  ): Promise<MutationResult<SignInResponse>> => {
    try {
      return { data: await mutation.mutateAsync(payload), error: null };
    } catch (error) {
      return toFailure(error);
    }
  };

  return { signInUser, isPending: mutation.isPending };
};
