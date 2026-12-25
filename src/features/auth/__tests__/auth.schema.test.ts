import { signInSchema, signUpSchema } from '../auth.schema';

describe('auth.schema', () => {
  describe('signInSchema', () => {
    it('accepts a valid email and password', () => {
      // Arrange
      const input = { email: 'user@example.com', password: 'password123' };

      // Act
      const result = signInSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(input);
      }
    });

    it('rejects an invalid email address', () => {
      // Arrange
      const input = { email: 'not-an-email', password: 'password123' };

      // Act
      const result = signInSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe(
          'Please enter a valid email',
        );
      }
    });

    it('rejects an empty password', () => {
      // Arrange
      const input = { email: 'user@example.com', password: '' };

      // Act
      const result = signInSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe('Password is required');
      }
    });

    it('accepts a short password, leaving password policy to sign-up', () => {
      // Arrange
      const input = { email: 'user@example.com', password: '123' };

      // Act
      const result = signInSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(true);
    });
  });

  describe('signUpSchema', () => {
    it('accepts valid sign-up input and trims username', () => {
      // Arrange
      const input = {
        email: 'user@example.com',
        username: '  omkar  ',
        password: 'password123',
      };

      // Act
      const result = signUpSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({
          email: 'user@example.com',
          username: 'omkar',
          password: 'password123',
        });
      }
    });

    it('rejects a whitespace-only username after trimming', () => {
      // Arrange
      const input = {
        email: 'user@example.com',
        username: '   ',
        password: 'password123',
      };

      // Act
      const result = signUpSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe(
          'Username must be at least 3 characters',
        );
      }
    });

    it('rejects a username shorter than 3 characters', () => {
      // Arrange
      const input = {
        email: 'user@example.com',
        username: 'ab',
        password: 'password123',
      };

      // Act
      const result = signUpSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe(
          'Username must be at least 3 characters',
        );
      }
    });

    it('rejects invalid email and short password', () => {
      // Arrange
      const input = {
        email: 'bad-email',
        username: 'omkar',
        password: '123',
      };

      // Act
      const result = signUpSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map(issue => issue.message);
        expect(messages).toContain('Please enter a valid email');
        expect(messages).toContain('Password must be at least 6 characters');
      }
    });

    it('rejects a username containing uppercase letters', () => {
      // Arrange
      const input = {
        email: 'user@example.com',
        username: 'Omkar',
        password: 'password123',
      };

      // Act
      const result = signUpSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe(
          'Username must be lowercase',
        );
      }
    });

    it.each(['  password123', 'password123  '])(
      'rejects a password with outer whitespace (%j)',
      password => {
        // Arrange
        const input = {
          email: 'user@example.com',
          username: 'omkar',
          password,
        };

        // Act
        const result = signUpSchema.safeParse(input);

        // Assert
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0]?.message).toBe(
            'Password cannot start or end with a space',
          );
        }
      },
    );

    it('accepts a password with a space in the middle', () => {
      // Arrange
      const input = {
        email: 'user@example.com',
        username: 'omkar',
        password: 'pass word 123',
      };

      // Act
      const result = signUpSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(true);
    });
  });
});
