// The active server-state implementation. Both folders fulfil `AuthServerState`
// (see server-state.types.ts). To switch, export from './tanstack-query'.
export {
  ServerStateProvider,
  useCurrentUser,
  useSignIn,
  useSignUp,
} from './manual';
