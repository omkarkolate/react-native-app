import type { StaticParamList } from '@react-navigation/native';
import type { RootNavigator } from './RootNavigator';

type RootNavigatorParamList = StaticParamList<typeof RootNavigator>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootNavigatorParamList {}
  }
}
