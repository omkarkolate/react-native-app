export type FieldErrors = Record<string, string>;

// The server answered with a non-success status.
export class ApiError extends Error {
  status: number;
  // Per-field messages from a validation failure (HTTP 422), keyed by field
  // name. Empty for every other kind of error.
  fieldErrors: FieldErrors;

  constructor(status: number, message: string, fieldErrors: FieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

// The request never got an answer: offline, DNS failure, connection dropped.
// Says nothing about the session, and is usually worth retrying.
export class NetworkError extends Error {
  constructor(
    message = 'Could not reach the server. Check your connection and try again.',
  ) {
    super(message);
    this.name = 'NetworkError';
  }
}

// The server did not answer within the time limit.
export class TimeoutError extends Error {
  constructor(message = 'Request timed out. Please try again.') {
    super(message);
    this.name = 'TimeoutError';
  }
}

// The backend sends validation failures as `errors: [{ email: '...' }, ...]`.
// Flatten that into one object, keeping the first message per field. Anything
// that doesn't match the expected shape is ignored rather than trusted.
export const parseFieldErrors = (errors: unknown): FieldErrors => {
  const fieldErrors: FieldErrors = {};

  if (!Array.isArray(errors)) {
    return fieldErrors;
  }

  for (const entry of errors) {
    if (!entry || typeof entry !== 'object') {
      continue;
    }

    for (const [field, message] of Object.entries(entry)) {
      if (typeof message === 'string' && !(field in fieldErrors)) {
        fieldErrors[field] = message;
      }
    }
  }

  return fieldErrors;
};
