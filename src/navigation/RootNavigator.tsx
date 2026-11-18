import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useIsSignedIn, useIsSignedOut } from '../features/auth';
import { HomeScreen } from '../features/home';
import { SignInScreen } from '../features/auth';

export const RootStack = createNativeStackNavigator({
  screens: {
    Home: {
      if: useIsSignedIn,
      screen: HomeScreen,
    },
    SignIn: {
      if: useIsSignedOut,
      screen: SignInScreen,
      options: {
        title: 'Sign in',
      },
    },
  },
});
