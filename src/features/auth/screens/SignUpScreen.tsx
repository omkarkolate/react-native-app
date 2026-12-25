import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation } from '@react-navigation/native';
import { Controller, useForm } from 'react-hook-form';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Button, TextField, theme } from '@ui';
import { applyServerFieldErrors } from '../auth.form';
import { SignUpFormType, signUpSchema } from '../auth.schema';
import { useSignUp } from '../hooks/useSignUp';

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
    } else if (
      !applyServerFieldErrors(formData, result.fieldErrors, setError)
    ) {
      Alert.alert('Sign Up Failed', result.error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Sign Up Screen</Text>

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
        name="username"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Username"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.username?.message}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username-new"
            textContentType="username"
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
            autoComplete="new-password"
            textContentType="newPassword"
          />
        )}
      />

      <Button
        title={isPending ? 'Signing Up...' : 'Sign Up'}
        disabled={isPending}
        onPress={handleSubmit(onSubmit)}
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
