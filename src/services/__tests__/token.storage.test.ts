import * as Keychain from 'react-native-keychain';
import { getTokens, removeTokens, saveTokens } from '../token.storage';

jest.mock('react-native-keychain', () => ({
  setGenericPassword: jest.fn(),
  getGenericPassword: jest.fn(),
  resetGenericPassword: jest.fn(),
}));

const mockedKeychain = Keychain as jest.Mocked<typeof Keychain>;

const createCredentials = (password: string): Keychain.UserCredentials =>
  ({
    username: 'auth',
    password,
    service: 'authApp.tokens',
  }) as Keychain.UserCredentials;

describe('token.storage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('saveTokens', () => {
    it('stores serialized access and refresh tokens under authApp.tokens', async () => {
      // Arrange
      const tokens = { accessToken: 'access-1', refreshToken: 'refresh-1' };

      // Act
      await saveTokens(tokens);

      // Assert
      expect(mockedKeychain.setGenericPassword).toHaveBeenCalledTimes(1);
      expect(mockedKeychain.setGenericPassword).toHaveBeenCalledWith(
        'auth',
        JSON.stringify(tokens),
        { service: 'authApp.tokens' },
      );
    });
  });

  describe('getTokens', () => {
    it('returns parsed tokens when valid credentials exist', async () => {
      // Arrange
      const tokens = { accessToken: 'access-1', refreshToken: 'refresh-1' };
      mockedKeychain.getGenericPassword.mockResolvedValue(
        createCredentials(JSON.stringify(tokens)),
      );

      // Act
      const result = await getTokens();

      // Assert
      expect(mockedKeychain.getGenericPassword).toHaveBeenCalledWith({
        service: 'authApp.tokens',
      });
      expect(result).toEqual(tokens);
    });

    it('returns null when no credentials are stored', async () => {
      // Arrange
      mockedKeychain.getGenericPassword.mockResolvedValue(false);

      // Act
      const result = await getTokens();

      // Assert
      expect(result).toBeNull();
    });

    it('returns null when stored JSON is malformed', async () => {
      // Arrange
      mockedKeychain.getGenericPassword.mockResolvedValue(
        createCredentials('{invalid-json'),
      );

      // Act
      const result = await getTokens();

      // Assert
      expect(result).toBeNull();
    });

    it('returns null when accessToken or refreshToken is missing', async () => {
      // Arrange
      mockedKeychain.getGenericPassword.mockResolvedValue(
        createCredentials(JSON.stringify({ accessToken: 'only-access' })),
      );

      // Act
      const result = await getTokens();

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('removeTokens', () => {
    it('resets keychain credentials for authApp.tokens', async () => {
      // Act
      await removeTokens();

      // Assert
      expect(mockedKeychain.resetGenericPassword).toHaveBeenCalledTimes(1);
      expect(mockedKeychain.resetGenericPassword).toHaveBeenCalledWith({
        service: 'authApp.tokens',
      });
    });
  });
});
