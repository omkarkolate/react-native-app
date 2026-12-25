import type { ReactNode } from 'react';

// Nothing is shared between hooks, so there is nothing to provide.
export const ServerStateProvider = ({ children }: { children: ReactNode }) =>
  children;
