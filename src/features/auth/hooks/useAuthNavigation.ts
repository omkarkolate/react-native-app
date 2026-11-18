import { useAuth } from '../state-management/context-reducer/auth.provider';

export const useIsSignedIn = () => {
  const { accessToken } = useAuth();
  return accessToken !== null;
};

export const useIsSignedOut = () => {
  const { accessToken } = useAuth();
  return accessToken === null;
};
