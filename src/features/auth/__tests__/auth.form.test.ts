import { applyServerFieldErrors } from '../auth.form';

describe('applyServerFieldErrors', () => {
  const formData = { email: 'a@b.co', username: 'Omkar', password: 'secret1' };

  it('sets a server error on each matching form field', () => {
    const setError = jest.fn();

    const applied = applyServerFieldErrors(
      formData,
      { username: 'Username must be lowercase', email: 'Email is invalid' },
      setError,
    );

    expect(applied).toBe(true);
    expect(setError).toHaveBeenCalledTimes(2);
    expect(setError).toHaveBeenCalledWith('username', {
      type: 'server',
      message: 'Username must be lowercase',
    });
    expect(setError).toHaveBeenCalledWith('email', {
      type: 'server',
      message: 'Email is invalid',
    });
  });

  it('reports false when no error belongs to the form', () => {
    const setError = jest.fn();

    expect(applyServerFieldErrors(formData, {}, setError)).toBe(false);
    expect(
      applyServerFieldErrors(formData, { role: 'Invalid user role' }, setError),
    ).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });
});
