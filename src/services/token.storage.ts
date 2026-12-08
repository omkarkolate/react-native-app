import * as Keychain from 'react-native-keychain';

const TOKEN_SERVICE = 'authApp.tokens';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export const saveTokens = async (tokens: AuthTokens): Promise<void> => {
  await Keychain.setGenericPassword('auth', JSON.stringify(tokens), {
    service: TOKEN_SERVICE,
  });
};

export const getTokens = async (): Promise<AuthTokens | null> => {
  const credentials = await Keychain.getGenericPassword({
    service: TOKEN_SERVICE,
  });

  if (!credentials) {
    return null;
  }

  try {
    const parsed = JSON.parse(credentials.password) as Partial<AuthTokens>;
    if (parsed.accessToken && parsed.refreshToken) {
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
      };
    }
    return null;
  } catch {
    return null;
  }
};

export const removeTokens = async (): Promise<void> => {
  await Keychain.resetGenericPassword({
    service: TOKEN_SERVICE,
  });
};
