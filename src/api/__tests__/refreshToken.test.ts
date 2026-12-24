import { getTokens, removeTokens, saveTokens } from '@services';
import { refreshAccessToken, setUnauthorizedHandler } from '../refreshToken';

jest.mock('@services', () => ({
  getTokens: jest.fn(),
  saveTokens: jest.fn(),
  removeTokens: jest.fn(),
}));

const mockedGetTokens = getTokens as jest.MockedFunction<typeof getTokens>;
const mockedSaveTokens = saveTokens as jest.MockedFunction<typeof saveTokens>;
const mockedRemoveTokens = removeTokens as jest.MockedFunction<
  typeof removeTokens
>;

const createJsonResponse = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(body),
  }) as unknown as Response;

describe('refreshAccessToken', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setUnauthorizedHandler(null);
  });

  it('returns the newer stored accessToken without hitting the network when already refreshed', async () => {
    // Arrange
    mockedGetTokens.mockResolvedValue({
      accessToken: 'new-access',
      refreshToken: 'refresh-1',
    });
    const sendRequest = jest.fn();

    // Act
    const token = await refreshAccessToken('old-access', sendRequest);

    // Assert
    expect(token).toBe('new-access');
    expect(sendRequest).not.toHaveBeenCalled();
  });

  it('deduplicates concurrent refresh calls into a single network request', async () => {
    // Arrange
    mockedGetTokens.mockResolvedValue({
      accessToken: 'old-access',
      refreshToken: 'refresh-1',
    });
    const sendRequest = jest.fn().mockResolvedValue(
      createJsonResponse({
        data: { accessToken: 'fresh-access', refreshToken: 'fresh-refresh' },
      }),
    );

    // Act
    const [first, second] = await Promise.all([
      refreshAccessToken('old-access', sendRequest),
      refreshAccessToken('old-access', sendRequest),
    ]);

    // Assert
    expect(first).toBe('fresh-access');
    expect(second).toBe('fresh-access');
    expect(sendRequest).toHaveBeenCalledTimes(1);
    expect(sendRequest).toHaveBeenCalledWith('/users/refresh-token', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: 'refresh-1' }),
    });
    expect(mockedSaveTokens).toHaveBeenCalledWith({
      accessToken: 'fresh-access',
      refreshToken: 'fresh-refresh',
    });
  });

  it('keeps existing refreshToken when server omits refreshToken in response', async () => {
    // Arrange
    mockedGetTokens.mockResolvedValue({
      accessToken: 'old-access',
      refreshToken: 'refresh-1',
    });
    const sendRequest = jest.fn().mockResolvedValue(
      createJsonResponse({
        data: { accessToken: 'fresh-access' },
      }),
    );

    // Act
    const token = await refreshAccessToken('old-access', sendRequest);

    // Assert
    expect(token).toBe('fresh-access');
    expect(mockedSaveTokens).toHaveBeenCalledWith({
      accessToken: 'fresh-access',
      refreshToken: 'refresh-1',
    });
  });

  it('clears tokens and triggers unauthorized handler when refreshToken is missing', async () => {
    // Arrange
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);
    mockedGetTokens.mockResolvedValue(null);
    const sendRequest = jest.fn();

    // Act
    const token = await refreshAccessToken('old-access', sendRequest);

    // Assert
    expect(token).toBeNull();
    expect(sendRequest).not.toHaveBeenCalled();
    expect(mockedRemoveTokens).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('clears tokens and triggers unauthorized handler when refresh endpoint returns 401', async () => {
    // Arrange
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);
    mockedGetTokens.mockResolvedValue({
      accessToken: 'old-access',
      refreshToken: 'expired-refresh',
    });
    const sendRequest = jest
      .fn()
      .mockResolvedValue(createJsonResponse({ message: 'Expired' }, 401));

    // Act
    const token = await refreshAccessToken('old-access', sendRequest);

    // Assert
    expect(token).toBeNull();
    expect(mockedRemoveTokens).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('preserves tokens and skips unauthorized handler on network errors', async () => {
    // Arrange
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);
    mockedGetTokens.mockResolvedValue({
      accessToken: 'old-access',
      refreshToken: 'refresh-1',
    });
    const sendRequest = jest.fn().mockRejectedValue(new Error('Network down'));

    // Act
    const token = await refreshAccessToken('old-access', sendRequest);

    // Assert
    expect(token).toBeNull();
    expect(mockedRemoveTokens).not.toHaveBeenCalled();
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
