import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { theme } from './theme';

type TextFieldProps = TextInputProps & {
  // Shown as the placeholder and read out by screen readers.
  label: string;
  // Validation message shown under the input.
  error?: string;
};

export const TextField = ({
  label,
  error,
  style,
  ...inputProps
}: TextFieldProps) => (
  <View style={styles.container}>
    <TextInput
      accessibilityLabel={label}
      placeholder={label}
      placeholderTextColor={theme.colors.textMuted}
      style={[styles.input, error ? styles.inputInvalid : null, style]}
      {...inputProps}
    />
    {error ? (
      <Text accessibilityRole="alert" style={styles.error}>
        {error}
      </Text>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    marginVertical: theme.spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    fontSize: theme.fontSize.body,
    color: theme.colors.text,
  },
  inputInvalid: {
    borderColor: theme.colors.danger,
  },
  error: {
    color: theme.colors.danger,
    marginTop: theme.spacing.xs,
  },
});
