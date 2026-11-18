import { createStaticNavigation } from '@react-navigation/native';
import { RootStack } from '@navigation/RootNavigator';
import { AuthProvider } from '@features/auth';

const Navigation = createStaticNavigation(RootStack);

function App() {
  return (
    <AuthProvider>
      <Navigation />
    </AuthProvider>
  );
}

export default App;
