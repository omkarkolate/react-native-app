import { configureStore, Middleware } from '@reduxjs/toolkit';
import {
  authReducer,
  restoreSession,
  signIn,
  signOut,
} from '../state-management/redux-toolkit/auth.slice';

jest.mock('@services', () => ({
  getTokens: jest.fn().mockResolvedValue(null),
  saveTokens: jest.fn().mockResolvedValue(undefined),
  removeTokens: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../auth.api', () => ({
  getCurrentUserApi: jest.fn().mockResolvedValue({}),
  signOutApi: jest.fn().mockResolvedValue({}),
}));

describe('redux auth slice', () => {
  it('never puts tokens into a dispatched action', async () => {
    // Anything that observes actions (DevTools, loggers, crash reporters)
    // sees exactly what this middleware sees.
    const actions: unknown[] = [];
    const recorder: Middleware = () => next => action => {
      actions.push(action);
      return next(action);
    };
    const store = configureStore({
      reducer: { auth: authReducer },
      middleware: getDefault => getDefault().concat(recorder),
    });

    await store.dispatch(restoreSession());
    await store.dispatch(
      signIn({ accessToken: 'SECRET-ACCESS', refreshToken: 'SECRET-REFRESH' }),
    );
    await store.dispatch(signOut());

    expect(store.getState().auth.status).toBe('signedOut');
    expect(actions.length).toBeGreaterThan(3);
    expect(JSON.stringify(actions)).not.toContain('SECRET');
  });
});
