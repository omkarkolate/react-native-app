import { Alert, Button, StyleSheet, Text, TextInput, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../state-management';
import { applyServerFieldErrors } from '../auth.form';
import { SignInFormType, signInSchema } from '../auth.schema';
import { useSignIn } from '../hooks/useSignIn';

export const SignInScreen = () => {
  const { signIn } = useAuth();
  const { signInUser, isPending } = useSignIn();
  const navigation = useNavigation();

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<SignInFormType>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (formData: SignInFormType) => {
    const result = await signInUser(formData);

    if (result.data) {
      reset();
      await signIn({
        accessToken: result.data.data.accessToken,
        refreshToken: result.data.data.refreshToken,
      });
    } else if (!applyServerFieldErrors(formData, result.fieldErrors, setError)) {
      Alert.alert('Sign In Failed', result.error);
    }
  };

  const handleSignUp = () => {
    reset();
    navigation.navigate('SignUp');
  }

  return (
    <View style={styles.container}>
      <Text>SignIn Screen</Text>

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            placeholder="Email"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            style={styles.input}
            inputMode="email"
            autoCapitalize="none"
            autoCorrect={false}
          />
        )}
      />
      {errors.email && <Text style={styles.error}>{errors.email.message}</Text>}

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            placeholder="Password"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            secureTextEntry
            style={styles.input}
            autoCapitalize="none"
          />
        )}
      />
      {errors.password && (
        <Text style={styles.error}>{errors.password.message}</Text>
      )}

      <Button
        title={isPending ? 'Signing In...' : 'Sign In'}
        color="#841584"
        disabled={isPending}
        onPress={() => handleSubmit(onSubmit)()}
      />

      <Text>Create Account</Text>
      <Button title="Sign Up" disabled={isPending} onPress={handleSignUp} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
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
  error: {
    color: 'red',
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
});
