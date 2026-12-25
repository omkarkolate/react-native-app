import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth, useCurrentUser } from '@features/auth';
import { Button, theme } from '@ui';

export const HomeScreen = () => {
  const { signOut } = useAuth();
  const { user, isPending, error } = useCurrentUser();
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
      <Text style={styles.text}>Home Screen</Text>
      <Text style={styles.text}>
        {isPending ? 'Loading your profile...' : null}
        {user ? `Signed in as ${user.username}` : null}
        {!user && error ? error : null}
      </Text>
      <Button
        title={isSigningOut ? 'Signing Out...' : 'Sign Out'}
        disabled={isSigningOut}
        onPress={handleSignOut}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  text: {
    color: theme.colors.text,
  },
});
