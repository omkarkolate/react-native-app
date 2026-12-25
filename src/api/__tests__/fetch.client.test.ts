import { getTokens, removeTokens, saveTokens } from '@services';
import { ApiError, NetworkError, TimeoutError } from '../api.error';
import { apiClient } from '../fetch.client';
import { setUnauthorizedHandler } from '../refreshToken';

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

const createFetchResponse = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(body),
  } as unknown as Response);

describe('apiClient', () => {
  const originalFetch = globalThis.fetch;
  let mockFetch: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    setUnauthorizedHandler(null);
    mockFetch = jest.fn();
    globalThis.fetch = mockFetch as unknown as typeof fetch;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  it('attaches Bearer token from storage and returns parsed JSON on success', async () => {
    // Arrange
    mockedGetTokens.mockResolvedValue({
      accessToken: 'access-123',
      refreshToken: 'refresh-123',
    });
    const payload = { success: true, data: { id: '1' } };
    mockFetch.mockResolvedValue(createFetchResponse(payload, 200));

    // Act
    const result = await apiClient<typeof payload>('/users/current-user');

    // Assert
    expect(result).toEqual(payload);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toMatch(/\/users\/current-user$/);
    expect(init.headers).toMatchObject({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: 'Bearer access-123',
    });
  });

  it('skips reading tokens and omits Authorization header when skipAuth is true', async () => {
    // Arrange
    const payload = { success: true };
    mockFetch.mockResolvedValue(createFetchResponse(payload, 200));

    // Act
    await apiClient('/users/login', { method: 'POST', skipAuth: true });

    // Assert
    expect(mockedGetTokens).not.toHaveBeenCalled();
    const [, init] = mockFetch.mock.calls[0];
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('throws ApiError with server message on non-OK responses', async () => {
    // Arrange
    mockedGetTokens.mockResolvedValue(null);
    mockFetch.mockResolvedValue(
      createFetchResponse({ message: 'User not found' }, 404),
    );

    // Act & Assert
    await expect(apiClient('/users/missing')).rejects.toEqual(
      expect.objectContaining({
        name: 'ApiError',
        status: 404,
        message: 'User not found',
      }),
    );
  });

  it('exposes per-field messages from a 422 validation response', async () => {
    // Arrange
    mockFetch.mockResolvedValue(
      createFetchResponse(
        {
          message: 'Received data is not valid',
          errors: [
            { username: 'Username must be lowercase' },
            { username: 'Username must be at lease 3 characters long' },
            { email: 'Email is invalid' },
          ],
        },
        422,
      ),
    );

    // Act & Assert
    await expect(
      apiClient('/users/register', { method: 'POST', skipAuth: true }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 422,
      message: 'Received data is not valid',
      fieldErrors: {
        username: 'Username must be lowercase',
        email: 'Email is invalid',
      },
    });
  });

  it.each([undefined, null, 'oops', [null, 'text', { field: 42 }]])(
    'ignores a malformed errors payload (%j)',
    async errors => {
      // Arrange
      mockFetch.mockResolvedValue(
        createFetchResponse({ message: 'Bad request', errors }, 400),
      );

      // Act & Assert
      await expect(
        apiClient('/users/register', { method: 'POST', skipAuth: true }),
      ).rejects.toMatchObject({ status: 400, fieldErrors: {} });
    },
  );

  it('never sends or stores cookies', async () => {
    // Arrange
    mockedGetTokens.mockResolvedValue(null);
    mockFetch.mockResolvedValue(createFetchResponse({ success: true }, 200));

    // Act
    await apiClient('/users/current-user');

    // Assert
    expect(mockFetch.mock.calls[0][1].credentials).toBe('omit');
  });

  it('falls back to status message when error response body is not JSON', async () => {
    // Arrange
    mockedGetTokens.mockResolvedValue(null);
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: jest.fn().mockRejectedValue(new Error('Invalid JSON')),
    } as unknown as Response);

    // Act & Assert
    await expect(apiClient('/users/broken')).rejects.toThrow(
      new ApiError(500, 'Request failed (500)'),
    );
  });

  it('refreshes token and retries once on 401 when skipAuth is false', async () => {
    // Arrange
    mockedGetTokens.mockResolvedValue({
      accessToken: 'expired-access',
      refreshToken: 'valid-refresh',
    });
    const successPayload = { success: true, data: { username: 'omkar' } };

    mockFetch
      .mockResolvedValueOnce(
        createFetchResponse({ message: 'Unauthorized' }, 401),
      )
      .mockResolvedValueOnce(
        createFetchResponse(
          {
            data: {
              accessToken: 'new-access',
              refreshToken: 'new-refresh',
            },
          },
          200,
        ),
      )
      .mockResolvedValueOnce(createFetchResponse(successPayload, 200));

    // Act
    const result = await apiClient<typeof successPayload>(
      '/users/current-user',
    );

    // Assert
    expect(result).toEqual(successPayload);
    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(mockedSaveTokens).toHaveBeenCalledWith({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    });
    expect(mockFetch.mock.calls[2][1].headers.Authorization).toBe(
      'Bearer new-access',
    );
    expect(mockedRemoveTokens).not.toHaveBeenCalled();
  });

  it('surfaces a network error, not a 401, when the refresh call cannot reach the server', async () => {
    // Arrange
    mockedGetTokens.mockResolvedValue({
      accessToken: 'expired-access',
      refreshToken: 'valid-refresh',
    });
    mockFetch
      .mockResolvedValueOnce(
        createFetchResponse({ message: 'Unauthorized' }, 401),
      )
      .mockRejectedValueOnce(new TypeError('Network request failed'));

    // Act
    let error: unknown;
    try {
      await apiClient('/users/current-user');
    } catch (e) {
      error = e;
    }

    // Assert
    expect(error).toBeInstanceOf(NetworkError);
    expect(error).not.toBeInstanceOf(ApiError);
    expect(mockedRemoveTokens).not.toHaveBeenCalled();
  });

  it('does not attempt token refresh on 401 when skipAuth is true', async () => {
    // Arrange
    mockFetch.mockResolvedValue(
      createFetchResponse({ message: 'Invalid credentials' }, 401),
    );

    // Act & Assert
    await expect(
      apiClient('/users/login', { method: 'POST', skipAuth: true }),
    ).rejects.toThrow(new ApiError(401, 'Invalid credentials'));
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockedGetTokens).not.toHaveBeenCalled();
  });

  it('throws a NetworkError when the request cannot reach the server', async () => {
    // Arrange
    mockedGetTokens.mockResolvedValue(null);
    mockFetch.mockRejectedValue(new TypeError('Network request failed'));

    // Act & Assert
    await expect(apiClient('/users/current-user')).rejects.toBeInstanceOf(
      NetworkError,
    );
  });

  it('throws a TimeoutError with a friendly message on AbortError', async () => {
    // Arrange
    mockedGetTokens.mockResolvedValue(null);
    const abortError = new Error('The operation was aborted');
    abortError.name = 'AbortError';
    mockFetch.mockRejectedValue(abortError);

    // Act & Assert
    const request = apiClient('/users/current-user');
    await expect(request).rejects.toBeInstanceOf(TimeoutError);
    await expect(request).rejects.toThrow(
      'Request timed out. Please try again.',
    );
  });
});
