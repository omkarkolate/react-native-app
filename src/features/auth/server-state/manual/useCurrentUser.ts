// Hand-written query: fetch on mount, ignore the answer after unmount.
// No cache: every screen that uses this makes its own request.
import { useEffect, useState } from 'react';
import { getCurrentUserApi } from '../../auth.api';
import type { AuthUser } from '../../auth.types';
import { toMessage } from '../to-error';

export const useCurrentUser = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isPending, setIsPending] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    const load = async () => {
      try {
        const response = await getCurrentUserApi();
        if (isActive) {
          setUser(response.data);
        }
      } catch (err) {
        if (isActive) {
          setError(toMessage(err));
        }
      } finally {
        if (isActive) {
          setIsPending(false);
        }
      }
    };

    load();

    return () => {
      isActive = false;
    };
  }, []);

  return { user, isPending, error };
};
