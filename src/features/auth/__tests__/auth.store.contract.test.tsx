// One suite, run against every auth store implementation. It proves the
// implementations are interchangeable and keeps the unused ones from rotting.

import ReactTestRenderer, { act } from 'react-test-renderer';
import { ApiError, apiClient, NetworkError, TimeoutError } from '@api';
import { getTokens, removeTokens, saveTokens } from '@services';
import { getCurrentUserApi, signOutApi } from '../auth.api';
import type { AuthContextType, AuthStore } from '../auth.types';
import * as contextReducer from '../state-management/context-reducer/auth.provider';
import * as reduxToolkit from '../state-management/redux-toolkit/auth.provider';
import * as zustandStore from '../state-management/zustand/auth.store';

jest.mock('@services', () => ({
  getTokens: jest.fn(),
  saveTokens: jest.fn(),
  removeTokens: jest.fn(),
}));

jest.mock('../auth.api', () => ({
  getCurrentUserApi: jest.fn(),
  signOutApi: jest.fn(),
}));

type Implementation = {
  name: string;
  store: AuthStore;
  // Module-level stores outlive a test; this puts them back to their start.
  reset?: () => void;
};

const implementations: Implementation[] = [
  { name: 'context-reducer', store: contextReducer },
  { name: 'redux-toolkit', store: reduxToolkit },
  {
    name: 'zustand',
    store: zustandStore,
    reset: zustandStore.resetAuthStore,
  },
];

const mockedGetTokens = getTokens as jest.MockedFunction<typeof getTokens>;
const mockedSaveTokens = saveTokens as jest.MockedFunction<typeof saveTokens>;
const mockedRemoveTokens = removeTokens as jest.MockedFunction<
  typeof removeTokens
>;
const mockedGetCurrentUser = getCurrentUserApi as jest.MockedFunction<
  typeof getCurrentUserApi
>;
const mockedSignOutApi = signOutApi as jest.MockedFunction<typeof signOutApi>;

const storedTokens = { accessToken: 'access-1', refreshToken: 'refresh-1' };
const neverSettles = <T,>() => new Promise<T>(() => {});

describe.each(implementations)('auth store: $name', ({ store, reset }) => {
  const { AuthProvider, useAuth } = store;
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

  // Renders the provider and exposes the latest contract value to the test.
  const renderAuth = async () => {
    const auth = {} as { current: AuthContextType };

    const Probe = () => {
      auth.current = useAuth();
      return null;
    };

    await act(async () => {
      renderer = ReactTestRenderer.create(
        <AuthProvider>
          <Probe />
        </AuthProvider>,
      );
    });

    return auth;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    reset?.();
    mockedSaveTokens.mockResolvedValue(undefined);
    mockedRemoveTokens.mockResolvedValue(undefined);
    mockedSignOutApi.mockResolvedValue({} as never);
  });

  afterEach(async () => {
    await act(async () => {
      renderer?.unmount();
    });
    renderer = undefined;
  });

  describe('session restore', () => {
    it('starts in the loading state', async () => {
      mockedGetTokens.mockReturnValue(neverSettles());

      const auth = await renderAuth();

      expect(auth.current.status).toBe('loading');
    });

    it('finishes as signed out when no tokens are stored', async () => {
      mockedGetTokens.mockResolvedValue(null);

      const auth = await renderAuth();

      expect(auth.current.status).toBe('signedOut');
      expect(mockedGetCurrentUser).not.toHaveBeenCalled();
    });

    it('finishes as signed out when token storage throws', async () => {
      mockedGetTokens.mockRejectedValue(new Error('Keychain unavailable'));

      const auth = await renderAuth();

      expect(auth.current.status).toBe('signedOut');
    });

    it('signs in from stored tokens without waiting for the server', async () => {
      mockedGetTokens.mockResolvedValue(storedTokens);
      mockedGetCurrentUser.mockReturnValue(neverSettles());

      const auth = await renderAuth();

      expect(auth.current.status).toBe('signedIn');
    });

    it('signs out and clears tokens when the server rejects the session', async () => {
      mockedGetTokens.mockResolvedValue(storedTokens);
      mockedGetCurrentUser.mockRejectedValue(new ApiError(401, 'Unauthorized'));

      const auth = await renderAuth();

      expect(auth.current.status).toBe('signedOut');
      expect(mockedRemoveTokens).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['a network failure', new NetworkError()],
      ['a timeout', new TimeoutError()],
      ['a server error', new ApiError(500, 'Internal Server Error')],
    ])('stays signed in when validation hits %s', async (_label, error) => {
      mockedGetTokens.mockResolvedValue(storedTokens);
      mockedGetCurrentUser.mockRejectedValue(error);

      const auth = await renderAuth();

      expect(auth.current.status).toBe('signedIn');
      expect(mockedRemoveTokens).not.toHaveBeenCalled();
    });
  });

  describe('signIn', () => {
    it('stores the tokens and becomes signed in', async () => {
      mockedGetTokens.mockResolvedValue(null);
      const auth = await renderAuth();

      await act(() => auth.current.signIn(storedTokens));

      expect(mockedSaveTokens).toHaveBeenCalledWith(storedTokens);
      expect(auth.current.status).toBe('signedIn');
    });

    it('rejects and stays signed out when the tokens cannot be stored', async () => {
      mockedGetTokens.mockResolvedValue(null);
      mockedSaveTokens.mockRejectedValue(new Error('Keychain unavailable'));
      const auth = await renderAuth();

      let failure: unknown;
      await act(async () => {
        failure = await auth.current.signIn(storedTokens).catch(e => e);
      });

      expect(failure).toBeDefined();
      expect(auth.current.status).toBe('signedOut');
    });
  });

  describe('signOut', () => {
    const renderSignedIn = async () => {
      mockedGetTokens.mockResolvedValue(storedTokens);
      mockedGetCurrentUser.mockResolvedValue({} as never);
      return renderAuth();
    };

    it('tells the server, clears tokens and becomes signed out', async () => {
      const auth = await renderSignedIn();

      await act(() => auth.current.signOut());

      expect(mockedSignOutApi).toHaveBeenCalledTimes(1);
      expect(mockedRemoveTokens).toHaveBeenCalledTimes(1);
      expect(auth.current.status).toBe('signedOut');
    });

    it('still signs out locally when the server cannot be reached', async () => {
      mockedSignOutApi.mockRejectedValue(new NetworkError());
      const auth = await renderSignedIn();

      await act(() => auth.current.signOut());

      expect(mockedRemoveTokens).toHaveBeenCalledTimes(1);
      expect(auth.current.status).toBe('signedOut');
    });
  });

  it('becomes signed out when the API layer reports a rejected session', async () => {
    mockedGetTokens.mockResolvedValue(storedTokens);
    mockedGetCurrentUser.mockResolvedValue({} as never);
    const auth = await renderAuth();
    expect(auth.current.status).toBe('signedIn');

    // A 401 with no refresh token left is the API layer's "rejected" path.
    mockedGetTokens.mockResolvedValue(null);
    const originalFetch = globalThis.fetch;
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({}),
    }) as unknown as typeof fetch;
    try {
      await act(async () => {
        await apiClient('/users/current-user').catch(() => {});
      });
    } finally {
      globalThis.fetch = originalFetch;
    }

    expect(auth.current.status).toBe('signedOut');
  });
});
