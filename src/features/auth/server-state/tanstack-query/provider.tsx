import { ReactNode, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../state-management';

// The query cache itself belongs to the shared `@query` layer. Auth's part is
// the rule only auth knows: cached data belongs to the signed-in user, so it
// is dropped on sign-out and the next account never sees it.
export const ServerStateProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const { status } = useAuth();

  useEffect(() => {
    if (status === 'signedOut') {
      queryClient.clear();
    }
  }, [status, queryClient]);

  return children;
};
