import { ApiError } from '@api';
import { removeTokens, saveTokens } from '@services';
import { getCurrentUserApi } from '../auth.api';
import { clearSession, persistSession, verifySession } from '../auth.session';

jest.mock('@services', () => ({
  getTokens: jest.fn(),
  saveTokens: jest.fn().mockResolvedValue(undefined),
  removeTokens: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../auth.api', () => ({
  getCurrentUserApi: jest.fn(),
  signOutApi: jest.fn().mockResolvedValue({}),
}));

const mockedGetCurrentUser = getCurrentUserApi as jest.Mock;
const mockedRemoveTokens = removeTokens as jest.Mock;
const mockedSaveTokens = saveTokens as jest.Mock;

// A request whose outcome the test decides later.
const pendingRequest = () => {
  let reject!: (error: unknown) => void;
  mockedGetCurrentUser.mockReturnValue(
    new Promise((_resolve, rejectRequest) => {
      reject = rejectRequest;
    }),
  );
  return { reject: (error: unknown) => reject(error) };
};

describe('verifySession', () => {
  beforeEach(() => {
    mockedGetCurrentUser.mockReset();
    mockedRemoveTokens.mockClear();
    mockedSaveTokens.mockClear();
  });

  it('clears tokens and reports rejected on a 401', async () => {
    mockedGetCurrentUser.mockRejectedValue(new ApiError(401, 'Unauthorized'));

    await expect(verifySession()).resolves.toBe('rejected');
    expect(mockedRemoveTokens).toHaveBeenCalledTimes(1);
  });

  it('leaves a newer session alone when an old check is rejected late', async () => {
    const request = pendingRequest();
    const check = verifySession();

    // The user signs out and signs in as someone else before the answer.
    await clearSession();
    await persistSession({ accessToken: 'new', refreshToken: 'new-refresh' });
    mockedRemoveTokens.mockClear();

    request.reject(new ApiError(401, 'Unauthorized'));

    await expect(check).resolves.toBe('unknown');
    expect(mockedSaveTokens).toHaveBeenCalledTimes(1);
    expect(mockedRemoveTokens).not.toHaveBeenCalled();
  });
});
