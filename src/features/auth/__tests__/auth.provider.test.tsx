import ReactTestRenderer, { act } from 'react-test-renderer';
import { ApiError } from '@api';
import { getTokens, removeTokens } from '@services';
import { getCurrentUserApi } from '../auth.api';
import { AuthProvider, useAuth } from '../state-management';

jest.mock('@services', () => ({
  getTokens: jest.fn(),
  saveTokens: jest.fn(),
  removeTokens: jest.fn(),
}));

jest.mock('../auth.api', () => ({
  getCurrentUserApi: jest.fn(),
  signOutApi: jest.fn(),
}));

const mockedGetTokens = getTokens as jest.MockedFunction<typeof getTokens>;
const mockedRemoveTokens = removeTokens as jest.MockedFunction<
  typeof removeTokens
>;
const mockedGetCurrentUser = getCurrentUserApi as jest.MockedFunction<
  typeof getCurrentUserApi
>;

const storedTokens = { accessToken: 'access-1', refreshToken: 'refresh-1' };

type AuthSnapshot = Pick<ReturnType<typeof useAuth>, 'accessToken' | 'isLoading'>;

// Renders the provider and exposes the latest context value to the test.
const renderAuth = async () => {
  const snapshot: { current: AuthSnapshot | null } = { current: null };

  const Probe = () => {
    const { accessToken, isLoading } = useAuth();
    snapshot.current = { accessToken, isLoading };
    return null;
  };

  await act(async () => {
    ReactTestRenderer.create(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
  });

  return snapshot;
};

describe('AuthProvider session restore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedRemoveTokens.mockResolvedValue(undefined);
  });

  it('finishes loading as signed out when no tokens are stored', async () => {
    mockedGetTokens.mockResolvedValue(null);

    const auth = await renderAuth();

    expect(auth.current).toEqual({ accessToken: null, isLoading: false });
    expect(mockedGetCurrentUser).not.toHaveBeenCalled();
  });

  it('finishes loading as signed out when token storage throws', async () => {
    mockedGetTokens.mockRejectedValue(new Error('Keychain unavailable'));

    const auth = await renderAuth();

    expect(auth.current).toEqual({ accessToken: null, isLoading: false });
  });

  it('signs in from stored tokens without waiting for the server', async () => {
    mockedGetTokens.mockResolvedValue(storedTokens);
    // A request that never settles: the slowest possible network.
    mockedGetCurrentUser.mockReturnValue(new Promise(() => {}));

    const auth = await renderAuth();

    expect(auth.current).toEqual({ accessToken: 'access-1', isLoading: false });
  });

  it('signs out and clears tokens when the server rejects the session', async () => {
    mockedGetTokens.mockResolvedValue(storedTokens);
    mockedGetCurrentUser.mockRejectedValue(new ApiError(401, 'Unauthorized'));

    const auth = await renderAuth();

    expect(auth.current).toEqual({ accessToken: null, isLoading: false });
    expect(mockedRemoveTokens).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a network failure', new TypeError('Network request failed')],
    ['a timeout', new Error('Request timed out. Please try again.')],
    ['a server error', new ApiError(500, 'Internal Server Error')],
  ])('stays signed in when validation hits %s', async (_label, error) => {
    mockedGetTokens.mockResolvedValue(storedTokens);
    mockedGetCurrentUser.mockRejectedValue(error);

    const auth = await renderAuth();

    expect(auth.current).toEqual({ accessToken: 'access-1', isLoading: false });
    expect(mockedRemoveTokens).not.toHaveBeenCalled();
  });
});
