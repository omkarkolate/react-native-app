import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  SignInScreen,
  SignUpScreen,
  useIsSignedIn,
  useIsSignedOut,
} from '@features/auth';
import { HomeScreen } from '@features/home';

export const RootNavigator = createNativeStackNavigator({
  groups: {
    SignedIn: {
      if: useIsSignedIn,
      screens: {
        Home: HomeScreen,
      },
    },

    SignedOut: {
      if: useIsSignedOut,
      screens: {
        SignIn: {
          screen: SignInScreen,
          options: {
            title: 'Sign in',
          },
        },
        SignUp: {
          screen: SignUpScreen,
          options: {
            title: 'Sign up',
          },
        },
      },
    },
  },
});
