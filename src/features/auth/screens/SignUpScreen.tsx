import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Alert, Button, StyleSheet, Text, TextInput, View } from 'react-native';
import { applyServerFieldErrors } from '../auth.form';
import { SignUpFormType, signUpSchema } from '../auth.schema';
import { useSignUp } from '../hooks/useSignUp';
import { useNavigation } from '@react-navigation/native';

export const SignUpScreen = () => {
  const navigation = useNavigation();
  const { signUp, isPending } = useSignUp();

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<SignUpFormType>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      email: '',
      username: '',
      password: '',
    },
  });

  const onSubmit = async (formData: SignUpFormType) => {
    const result = await signUp(formData);

    if (result.data) {
      reset();
      Alert.alert('Success', result.data.message, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } else if (!applyServerFieldErrors(formData, result.fieldErrors, setError)) {
      Alert.alert('Sign Up Failed', result.error);
    }
  };

  return (
    <View style={styles.container}>
      <Text>Sign Up Screen</Text>

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            placeholder="Email"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            inputMode="email"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
        )}
      />
      {errors.email && <Text style={styles.error}>{errors.email.message}</Text>}

      <Controller
        control={control}
        name="username"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            placeholder="Username"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
        )}
      />
      {errors.username && (
        <Text style={styles.error}>{errors.username.message}</Text>
      )}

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
            autoCapitalize="none"
            style={styles.input}
          />
        )}
      />
      {errors.password && (
        <Text style={styles.error}>{errors.password.message}</Text>
      )}

      <Button
        title={isPending ? 'Signing Up...' : 'Sign Up'}
        disabled={isPending}
        onPress={() => handleSubmit(onSubmit)()}
      />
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