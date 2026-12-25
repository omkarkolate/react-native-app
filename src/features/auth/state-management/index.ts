// The active auth store. Each folder here is a complete implementation of the
// `AuthStore` contract (see auth.types.ts); the app uses exactly one.
// To switch, change which line is exported. Nothing else in the app changes.

export { AuthProvider, useAuth } from './context-reducer/auth.provider';
