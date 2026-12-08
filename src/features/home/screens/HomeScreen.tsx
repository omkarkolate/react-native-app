import { useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@features/auth';

export const HomeScreen = () => {
  const { signOut } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text>Home Screen</Text>
      <Button
        title={isSigningOut ? 'Signing Out...' : 'Sign Out'}
        color="#2196F3"
        disabled={isSigningOut}
        onPress={handleSignOut}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
