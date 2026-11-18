import { Button, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '../state-management/context-reducer/auth.provider';
import { useState } from 'react';

export function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const { signIn } = useAuth();
  return (
    <View style={styles.container}>
      <Text>SignIn Screen</Text>
      <TextInput
        placeholder="Email"
        value={email}
        onChangeText={text => setEmail(text)}
        style={styles.input}
        autoCapitalize="none"
      />
      <TextInput
        placeholder="Password"
        value={password}
        onChangeText={text => setPassword(text)}
        secureTextEntry
        style={styles.input}
        autoCapitalize="none"
      />
      <Button title="Sign In" color="#841584" onPress={() => signIn('token')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    // justifyContent: 'center',
    padding: 20,
  },

  input: {
    borderWidth: 1,
    borderColor: 'black',
    marginVertical: 10,
    width: '100%',
    padding: 10,
    fontSize: 16,
  },
});
