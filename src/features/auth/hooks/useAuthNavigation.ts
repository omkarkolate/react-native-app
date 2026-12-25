import { useAuth } from '../state-management';

export const useIsSignedIn = () => useAuth().status === 'signedIn';

export const useIsSignedOut = () => useAuth().status === 'signedOut';
