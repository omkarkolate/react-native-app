import { createStaticNavigation } from '@react-navigation/native';
import BootSplash from 'react-native-bootsplash';
import { RootNavigator } from '@navigation/RootNavigator';
import { AuthProvider, useAuth } from '@features/auth';

const Navigation = createStaticNavigation(RootNavigator);

const AppContent = () => {
  const { isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  return (
    <Navigation
      onReady={() => {
        BootSplash.hide({ fade: true });
      }}
    />
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
