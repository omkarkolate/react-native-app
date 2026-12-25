/* eslint-env jest */

// Native modules don't exist in Jest's Node environment, so any test that
// imports them (directly or through App) needs a JS stand-in.

jest.mock('react-native-bootsplash', () => ({
  __esModule: true,
  default: {
    hide: jest.fn().mockResolvedValue(undefined),
    isVisible: jest.fn().mockResolvedValue(false),
  },
}));

// Default: an empty keychain. Tests that care about stored tokens override
// these per test, or mock '@services' instead.
jest.mock('react-native-keychain', () => ({
  setGenericPassword: jest.fn().mockResolvedValue(true),
  getGenericPassword: jest.fn().mockResolvedValue(false),
  resetGenericPassword: jest.fn().mockResolvedValue(true),
}));
