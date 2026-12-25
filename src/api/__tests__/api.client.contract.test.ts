// One suite, run against every HTTP client. Each client gets a fake transport
// so the same expectations apply to both.

import { AxiosError, AxiosHeaders, AxiosResponse } from 'axios';
import { getTokens, removeTokens, saveTokens } from '@services';
import { ApiError, NetworkError, TimeoutError } from '../api.error';
import type { ApiClient } from '../api.types';
import {
  apiClient as axiosClient,
  axiosInstance,
  refreshInstance,
} from '../clients/axios.client';
import { apiClient as fetchClient } from '../clients/fetch.client';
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

type Reply =
  | { status: number; body: unknown }
  | { fail: 'network' | 'timeout' };

type SentRequest = {
  url: string;
  method: string;
  // The JSON body as the server would parse it.
  body: unknown;
  authorization?: string;
  contentType?: string;
  omitsCookies: boolean;
};

type Transport = {
  // Queues one reply per request, in order.
  queue: (...replies: Reply[]) => void;
  sent: () => SentRequest[];
};

// A string body is sent as-is, to imitate a non-JSON response.
const toText = (body: unknown) =>
  typeof body === 'string' ? body : JSON.stringify(body);

const fetchTransport = (): Transport => {
  const mockFetch = jest.fn();
  globalThis.fetch = mockFetch as unknown as typeof fetch;

  return {
    queue: (...replies) =>
      replies.forEach(reply =>
        mockFetch.mockImplementationOnce(async () => {
          if ('fail' in reply) {
            const error = new TypeError('Network request failed');
            if (reply.fail === 'timeout') {
              error.name = 'AbortError';
            }
            throw error;
          }
          return {
            ok: reply.status >= 200 && reply.status < 300,
            status: reply.status,
            json: async () => JSON.parse(toText(reply.body)),
          } as Response;
        }),
      ),
    sent: () =>
      mockFetch.mock.calls.map(([url, init]) => ({
        url,
        method: init.method ?? 'GET',
        body: init.body === undefined ? undefined : JSON.parse(init.body),
        authorization: init.headers.Authorization,
        contentType: init.headers['Content-Type'],
        omitsCookies: init.credentials === 'omit',
      })),
  };
};

const axiosTransport = (): Transport => {
  const replies: Reply[] = [];
  const requests: SentRequest[] = [];

  const adapter = async (request: any): Promise<AxiosResponse> => {
    requests.push({
      url: `${request.baseURL}${request.url}`,
      method: (request.method ?? 'get').toUpperCase(),
      body: request.data === undefined ? undefined : JSON.parse(request.data),
      authorization: request.headers.get('Authorization') ?? undefined,
      contentType: request.headers.get('Content-Type') ?? undefined,
      omitsCookies: request.withCredentials === false,
    });

    const reply = replies.shift()!;
    if ('fail' in reply) {
      throw new AxiosError(
        reply.fail,
        reply.fail === 'timeout' ? 'ETIMEDOUT' : 'ERR_NETWORK',
        request,
      );
    }

    const response = {
      data: toText(reply.body),
      status: reply.status,
      statusText: '',
      headers: new AxiosHeaders(),
      config: request,
    };
    if (request.validateStatus(reply.status)) {
      return response;
    }
    // A real adapter rejects with the response attached; the client's
    // `transformResponse` is applied to it by Axios.
    throw new AxiosError('failed', 'ERR_BAD_RESPONSE', request, {}, response);
  };

  axiosInstance.defaults.adapter = adapter;
  refreshInstance.defaults.adapter = adapter;

  return {
    queue: (...next) => replies.push(...next),
    sent: () => requests,
  };
};

const clients: {
  name: string;
  apiClient: ApiClient;
  createTransport: () => Transport;
}[] = [
  { name: 'fetch', apiClient: fetchClient, createTransport: fetchTransport },
  { name: 'axios', apiClient: axiosClient, createTransport: axiosTransport },
];

const unauthorized = { status: 401, body: { message: 'Unauthorized' } };
const tokens = { accessToken: 'access-123', refreshToken: 'refresh-123' };

describe.each(clients)(
  'api client: $name',
  ({ apiClient, createTransport }) => {
    const originalFetch = globalThis.fetch;
    let transport: Transport;

    beforeEach(() => {
      jest.clearAllMocks();
      setUnauthorizedHandler(null);
      transport = createTransport();
    });

    afterAll(() => {
      globalThis.fetch = originalFetch;
    });

    it('attaches the stored token and returns the parsed body', async () => {
      mockedGetTokens.mockResolvedValue(tokens);
      transport.queue({ status: 200, body: { success: true } });

      await expect(apiClient('/users/current-user')).resolves.toEqual({
        success: true,
      });

      expect(transport.sent()[0]).toMatchObject({
        method: 'GET',
        authorization: 'Bearer access-123',
        contentType: 'application/json',
      });
      expect(transport.sent()[0].body).toBeUndefined();
      expect(transport.sent()[0].url).toMatch(
        /\/api\/v1\/users\/current-user$/,
      );
    });

    it('never sends or stores cookies', async () => {
      mockedGetTokens.mockResolvedValue(null);
      transport.queue({ status: 200, body: {} });

      await apiClient('/users/current-user');

      expect(transport.sent()[0].omitsCookies).toBe(true);
    });

    it('skips the token when skipAuth is true', async () => {
      transport.queue({ status: 200, body: {} });

      await apiClient('/users/login', {
        method: 'POST',
        body: { email: 'a@b.co' },
        skipAuth: true,
      });

      expect(transport.sent()[0]).toMatchObject({
        method: 'POST',
        body: { email: 'a@b.co' },
      });
      expect(mockedGetTokens).not.toHaveBeenCalled();
      expect(transport.sent()[0].authorization).toBeUndefined();
    });

    it('returns null for a successful non-JSON body', async () => {
      mockedGetTokens.mockResolvedValue(null);
      transport.queue({ status: 200, body: '<html></html>' });

      await expect(apiClient('/users/current-user')).resolves.toBeNull();
    });

    it('throws ApiError with the server message', async () => {
      mockedGetTokens.mockResolvedValue(null);
      transport.queue({ status: 404, body: { message: 'User not found' } });

      await expect(apiClient('/users/missing')).rejects.toMatchObject({
        name: 'ApiError',
        status: 404,
        message: 'User not found',
      });
    });

    it('falls back to a status message for a non-JSON error body', async () => {
      mockedGetTokens.mockResolvedValue(null);
      transport.queue({ status: 500, body: '<html></html>' });

      await expect(apiClient('/users/broken')).rejects.toMatchObject({
        status: 500,
        message: 'Request failed (500)',
      });
    });

    it('exposes per-field messages from a 422 response', async () => {
      transport.queue({
        status: 422,
        body: {
          message: 'Received data is not valid',
          errors: [
            { username: 'Username must be lowercase' },
            { username: 'Username is too short' },
            { email: 'Email is invalid' },
          ],
        },
      });

      await expect(
        apiClient('/users/register', { method: 'POST', skipAuth: true }),
      ).rejects.toMatchObject({
        status: 422,
        fieldErrors: {
          username: 'Username must be lowercase',
          email: 'Email is invalid',
        },
      });
    });

    it.each([undefined, null, 'oops', [null, 'text', { field: 42 }]])(
      'ignores a malformed errors payload (%j)',
      async errors => {
        transport.queue({ status: 400, body: { message: 'Bad', errors } });

        await expect(
          apiClient('/users/register', { method: 'POST', skipAuth: true }),
        ).rejects.toMatchObject({ status: 400, fieldErrors: {} });
      },
    );

    it('refreshes the token and retries once on 401', async () => {
      mockedGetTokens.mockResolvedValue(tokens);
      transport.queue(
        unauthorized,
        {
          status: 200,
          body: { data: { accessToken: 'new', refreshToken: 'new-refresh' } },
        },
        { status: 200, body: { success: true } },
      );

      await expect(apiClient('/users/current-user')).resolves.toEqual({
        success: true,
      });

      expect(mockedSaveTokens).toHaveBeenCalledWith({
        accessToken: 'new',
        refreshToken: 'new-refresh',
      });
      expect(transport.sent()[1]).toMatchObject({
        method: 'POST',
        body: { refreshToken: 'refresh-123' },
      });
      expect(transport.sent()[1].url).toMatch(/\/users\/refresh-token$/);
      expect(transport.sent()[2].authorization).toBe('Bearer new');
      expect(mockedRemoveTokens).not.toHaveBeenCalled();
    });

    it('repeats the method and body on the retry after a refresh', async () => {
      mockedGetTokens.mockResolvedValue(tokens);
      transport.queue(
        unauthorized,
        { status: 200, body: { data: { accessToken: 'new' } } },
        { status: 200, body: {} },
      );

      await apiClient('/todos', { method: 'POST', body: { title: 'Write' } });

      const [first, , retry] = transport.sent();
      expect(first).toMatchObject({ method: 'POST', body: { title: 'Write' } });
      expect(retry).toMatchObject({
        method: 'POST',
        body: { title: 'Write' },
        contentType: 'application/json',
        authorization: 'Bearer new',
      });
    });

    it('does not loop when the retried request is also rejected', async () => {
      mockedGetTokens.mockResolvedValue(tokens);
      transport.queue(
        unauthorized,
        { status: 200, body: { data: { accessToken: 'new' } } },
        unauthorized,
      );

      await expect(apiClient('/users/current-user')).rejects.toMatchObject({
        status: 401,
      });
      expect(transport.sent()).toHaveLength(3);
    });

    it('ends the session when the refresh is rejected', async () => {
      mockedGetTokens.mockResolvedValue(tokens);
      const onUnauthorized = jest.fn();
      setUnauthorizedHandler(onUnauthorized);
      transport.queue(unauthorized, unauthorized);

      await expect(apiClient('/users/current-user')).rejects.toMatchObject({
        status: 401,
        message: 'Unauthorized',
      });
      expect(mockedRemoveTokens).toHaveBeenCalledTimes(1);
      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });

    it.each(['network', 'timeout'] as const)(
      'keeps the tokens when the refresh fails with a %s error',
      async fail => {
        mockedGetTokens.mockResolvedValue(tokens);
        transport.queue(unauthorized, { fail });

        await expect(apiClient('/users/current-user')).rejects.toBeInstanceOf(
          fail === 'network' ? NetworkError : TimeoutError,
        );
        expect(mockedRemoveTokens).not.toHaveBeenCalled();
      },
    );

    it('does not refresh on 401 when skipAuth is true', async () => {
      transport.queue({
        status: 401,
        body: { message: 'Invalid credentials' },
      });

      await expect(
        apiClient('/users/login', { method: 'POST', skipAuth: true }),
      ).rejects.toMatchObject({ status: 401, message: 'Invalid credentials' });
      expect(transport.sent()).toHaveLength(1);
    });

    it('throws NetworkError when the server cannot be reached', async () => {
      mockedGetTokens.mockResolvedValue(null);
      transport.queue({ fail: 'network' });

      const request = apiClient('/users/current-user');
      await expect(request).rejects.toBeInstanceOf(NetworkError);
      await expect(request).rejects.not.toBeInstanceOf(ApiError);
    });

    it('throws TimeoutError when the request times out', async () => {
      mockedGetTokens.mockResolvedValue(null);
      transport.queue({ fail: 'timeout' });

      await expect(apiClient('/users/current-user')).rejects.toBeInstanceOf(
        TimeoutError,
      );
    });
  },
);
