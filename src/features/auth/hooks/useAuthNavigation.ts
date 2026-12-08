import { useAuth } from '../state-management';

export const useIsSignedIn = () => {
  const { accessToken, isLoading } = useAuth();
  return !isLoading && accessToken !== null;
};

export const useIsSignedOut = () => {
  const { accessToken, isLoading } = useAuth();
  return !isLoading && accessToken === null;
};
