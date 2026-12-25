import { Pressable, StyleSheet, Text } from 'react-native';
import { theme } from './theme';

type ButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  // 'primary' is the main action on a screen; 'text' is a secondary action.
  variant?: 'primary' | 'text';
};

export const Button = ({
  title,
  onPress,
  disabled = false,
  variant = 'primary',
}: ButtonProps) => {
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        isPrimary && styles.primary,
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Text style={[styles.label, isPrimary && styles.primaryLabel]}>
        {title}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.md,
    marginVertical: theme.spacing.sm,
  },
  primary: {
    backgroundColor: theme.colors.primary,
  },
  dimmed: {
    opacity: 0.5,
  },
  label: {
    fontSize: theme.fontSize.button,
    color: theme.colors.primary,
  },
  primaryLabel: {
    color: theme.colors.textOnPrimary,
    fontWeight: '600',
  },
});
