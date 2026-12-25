import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { FieldErrors } from '@api';

// Shows server-side validation messages under the matching inputs.
// Returns false when none of them belong to this form, so the caller can fall
// back to a generic alert instead of failing silently.
export const applyServerFieldErrors = <T extends FieldValues>(
  formData: T,
  fieldErrors: FieldErrors,
  setError: UseFormSetError<T>,
): boolean => {
  const fields = (Object.keys(formData) as Path<T>[]).filter(
    field => fieldErrors[field],
  );

  fields.forEach(field => {
    setError(field, { type: 'server', message: fieldErrors[field] });
  });

  return fields.length > 0;
};
