export type FieldErrors = Record<string, string>;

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
