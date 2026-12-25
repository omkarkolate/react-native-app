import { ApiError } from '@api';

export const toMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong';

export const toFailure = (error: unknown) => ({
  data: null,
  error: toMessage(error),
  fieldErrors: error instanceof ApiError ? error.fieldErrors : {},
});
