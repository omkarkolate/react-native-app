// TanStack Query: cached under a key, so every screen asking for the current
// user shares one request and one result.
import { useQuery } from '@tanstack/react-query';
import { getCurrentUserApi } from '../../auth.api';
import { toMessage } from '../to-error';

export const currentUserKey = ['auth', 'current-user'] as const;

export const useCurrentUser = () => {
  const query = useQuery({
    queryKey: currentUserKey,
    queryFn: async () => (await getCurrentUserApi()).data,
  });

  return {
    user: query.data ?? null,
    isPending: query.isPending,
    error: query.error ? toMessage(query.error) : null,
  };
};
