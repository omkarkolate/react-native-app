// The contract every HTTP client implements. Callers depend on this, not on
// fetch or Axios.
export type RequestOptions = RequestInit & {
  skipAuth?: boolean;
  timeoutMs?: number;
};

export type ApiClient = <T>(
  endpoint: string,
  options?: RequestOptions,
) => Promise<T>;
