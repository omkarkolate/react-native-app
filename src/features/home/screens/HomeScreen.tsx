import { Button, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@features/auth';

export const HomeScreen = () => {
  const { signOut } = useAuth();
  return (
    <View style={styles.container}>
      <Text>Home Screen</Text>
      <Button title="Sign Out" color="#2196F3" onPress={signOut} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
