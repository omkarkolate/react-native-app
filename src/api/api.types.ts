// The contract every HTTP client implements. It names only what a request
// means, nothing that belongs to fetch or Axios, so neither client has
// options it must silently ignore.
export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  // A JSON-serialisable value. The client serialises it.
  body?: unknown;
  headers?: Record<string, string>;
  skipAuth?: boolean;
  timeoutMs?: number;
};

export type ApiClient = <T>(
  endpoint: string,
  options?: RequestOptions,
) => Promise<T>;

// What token refresh needs from a client: POST one JSON body and report the
// status and parsed body. It resolves for every status and rejects (with a
// NetworkError or TimeoutError) only when no response arrived.
export type RefreshTransport = (
  endpoint: string,
  body: unknown,
) => Promise<{ status: number; data: unknown }>;
