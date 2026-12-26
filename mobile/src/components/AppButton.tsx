import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, shadow, spacing, touch, typography } from '../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

type AppButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
};

type VariantStyle = { background: string; pressed: string; text: string };

// secondary uses primaryPressed for its text: primary on blush is only 4.31:1, primaryPressed is 5.96:1.
const VARIANTS: Record<ButtonVariant, VariantStyle> = {
  primary: { background: colors.primary, pressed: colors.primaryPressed, text: colors.surface },
  secondary: { background: colors.blush, pressed: colors.pink, text: colors.primaryPressed },
  danger: { background: colors.danger, pressed: colors.primaryPressed, text: colors.surface },
  ghost: { background: 'transparent', pressed: colors.blush, text: colors.primaryPressed },
};

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  accessibilityLabel,
}: AppButtonProps) {
  const v = VARIANTS[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: pressed ? v.pressed : v.background },
        variant === 'primary' && !inactive && styles.raised,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.text} />
      ) : (
        <Text style={[styles.label, { color: v.text }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touch.minHeight + 4,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  raised: {
    ...shadow,
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  pressed: { transform: [{ scale: 0.985 }] },
  label: { ...typography.body, fontWeight: '600', letterSpacing: 0.2 },
  disabled: { opacity: 0.5 },
});
