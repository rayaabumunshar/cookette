import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

import { colors, radius, shadow, spacing, typography } from '../theme';

type ToastProps = {
  message: string;
  /** Called when the bubble has faded away, so the screen can remove it. */
  onDone: () => void;
};

// A small soft bubble near the bottom of the screen: pops in, waits, fades out.
export function Toast({ message, onDone }: ToastProps) {
  const [visible] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.sequence([
      Animated.spring(visible, { toValue: 1, useNativeDriver: true }),
      Animated.delay(1800),
      Animated.timing(visible, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]);
    animation.start(({ finished }) => {
      if (finished) onDone();
    });
    return () => animation.stop();
  }, [visible, onDone]);

  const rise = visible.interpolate({ inputRange: [0, 1], outputRange: [20, 0] });

  return (
    <Animated.View
      style={[styles.toast, { opacity: visible, transform: [{ translateY: rise }] }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      pointerEvents="none"
    >
      <Ionicons name="heart" size={18} color={colors.surface} />
      <Text style={styles.message}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: spacing.xxl,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryPressed,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    ...shadow,
  },
  message: { ...typography.label, color: colors.surface },
});
