import { createStaticNavigation } from '@react-navigation/native';
import BootSplash from 'react-native-bootsplash';
import { RootNavigator } from '@navigation';
import { QueryProvider } from '@query';
import { AuthProvider, ServerStateProvider, useAuth } from '@features/auth';

const Navigation = createStaticNavigation(RootNavigator);

const AppContent = () => {
  const { status } = useAuth();

  if (status === 'loading') {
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
    <QueryProvider>
      <AuthProvider>
        <ServerStateProvider>
          <AppContent />
        </ServerStateProvider>
      </AuthProvider>
    </QueryProvider>
  );
};

export default App;
