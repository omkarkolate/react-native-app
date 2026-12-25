// The one place environment-dependent values live. There is a single backend
// today, so this is a plain object. When a second environment appears (staging,
// local API), this is the only file that has to learn about it.
export const config = {
  apiBaseUrl:
    'https://prod-main-api-704464-00tre1p1erm.compute.instacloud-edge.com/api/v1',
  requestTimeoutMs: 15000,
} as const;
