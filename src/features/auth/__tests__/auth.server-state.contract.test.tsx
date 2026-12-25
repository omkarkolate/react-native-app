// One suite, run against both server-state implementations.

import ReactTestRenderer, { act } from 'react-test-renderer';
import { ApiError } from '@api';
import { QueryProvider } from '@query';
import { getCurrentUserApi, signInApi, signUpApi } from '../auth.api';
import * as manual from '../server-state/manual';
import type { AuthServerState } from '../server-state/server-state.types';
import * as tanstack from '../server-state/tanstack-query';

jest.mock('../auth.api', () => ({
  getCurrentUserApi: jest.fn(),
  signInApi: jest.fn(),
  signUpApi: jest.fn(),
}));

let mockStatus = 'signedIn';
jest.mock('../state-management', () => ({
  useAuth: () => ({ status: mockStatus }),
}));

const mockedCurrentUser = getCurrentUserApi as jest.Mock;
const mockedSignIn = signInApi as jest.Mock;
const mockedSignUp = signUpApi as jest.Mock;

const implementations: { name: string; serverState: AuthServerState }[] = [
  { name: 'manual', serverState: manual },
  { name: 'tanstack-query', serverState: tanstack },
];

const settle = () =>
  act(async () => {
    await new Promise<void>(resolve => setTimeout(() => resolve(), 0));
  });

describe.each(implementations)('server state: $name', ({ serverState }) => {
  const { ServerStateProvider, useCurrentUser, useSignIn, useSignUp } =
    serverState;
  let renderer: ReactTestRenderer.ReactTestRenderer;

  const renderHook = async <T,>(useHook: () => T) => {
    const result = {} as { current: T };
    const Probe = () => {
      result.current = useHook();
      return null;
    };
    const tree = (mounted: boolean) => (
      <QueryProvider>
        <ServerStateProvider>{mounted ? <Probe /> : null}</ServerStateProvider>
      </QueryProvider>
    );

    await act(async () => {
      renderer = ReactTestRenderer.create(tree(true));
    });

    const setMounted = (mounted: boolean) =>
      act(async () => renderer.update(tree(mounted)));

    return { result, setMounted };
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockStatus = 'signedIn';
  });

  afterEach(async () => {
    await act(async () => renderer.unmount());
  });

  describe.each([
    ['useSignIn', () => useSignIn().signInUser, mockedSignIn],
    ['useSignUp', () => useSignUp().signUp, mockedSignUp],
  ] as const)('%s', (_name, useMutate, api) => {
    it('returns the response', async () => {
      api.mockResolvedValue({ message: 'ok' });
      const { result } = await renderHook<any>(useMutate);

      let outcome;
      await act(async () => {
        outcome = await result.current({});
      });

      expect(outcome).toEqual({ data: { message: 'ok' }, error: null });
    });

    it('returns the message and field errors instead of throwing', async () => {
      api.mockRejectedValue(
        new ApiError(422, 'Not valid', { email: 'Email is invalid' }),
      );
      const { result } = await renderHook<any>(useMutate);

      let outcome;
      await act(async () => {
        outcome = await result.current({});
      });

      expect(outcome).toEqual({
        data: null,
        error: 'Not valid',
        fieldErrors: { email: 'Email is invalid' },
      });
    });
  });

  describe('useCurrentUser', () => {
    it('loads the user', async () => {
      mockedCurrentUser.mockResolvedValue({ data: { username: 'omkar' } });

      const { result } = await renderHook(useCurrentUser);
      await settle();

      expect(result.current).toEqual({
        user: { username: 'omkar' },
        isPending: false,
        error: null,
      });
    });

    it('reports the error message', async () => {
      mockedCurrentUser.mockRejectedValue(new ApiError(404, 'Not found'));

      const { result } = await renderHook(useCurrentUser);
      await settle();

      expect(result.current.error).toBe('Not found');
      expect(result.current.user).toBeNull();
    });

    it("does not show the previous account's user after sign-out", async () => {
      mockedCurrentUser.mockResolvedValue({ data: { username: 'first' } });
      const { result, setMounted } = await renderHook(useCurrentUser);
      await settle();

      mockStatus = 'signedOut';
      await setMounted(false);
      mockStatus = 'signedIn';
      mockedCurrentUser.mockReturnValue(new Promise(() => {}));
      await setMounted(true);

      expect(result.current.user).toBeNull();
    });
  });
});
