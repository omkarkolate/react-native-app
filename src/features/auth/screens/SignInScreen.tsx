import { Alert, StyleSheet, Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation } from '@react-navigation/native';
import { Button, TextField, theme } from '@ui';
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
    } else if (
      !applyServerFieldErrors(formData, result.fieldErrors, setError)
    ) {
      Alert.alert('Sign In Failed', result.error);
    }
  };

  const handleSignUp = () => {
    reset();
    navigation.navigate('SignUp');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.text}>SignIn Screen</Text>

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Email"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.email?.message}
            inputMode="email"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Password"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.password?.message}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
          />
        )}
      />

      <Button
        title={isPending ? 'Signing In...' : 'Sign In'}
        disabled={isPending}
        onPress={handleSubmit(onSubmit)}
      />

      <Text style={styles.text}>Create Account</Text>
      <Button
        title="Sign Up"
        variant="text"
        disabled={isPending}
        onPress={handleSignUp}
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
