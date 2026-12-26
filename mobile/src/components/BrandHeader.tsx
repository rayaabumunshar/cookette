import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../theme';

type BrandHeaderProps = {
  title: string;
  subtitle?: string;
};

// Wordmark + page title for the signed-out screens, with two soft shapes as a quiet backdrop.
export function BrandHeader({ title, subtitle }: BrandHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.blob} pointerEvents="none" />
      <View style={styles.dot} pointerEvents="none" />
      <Text style={styles.wordmark} accessibilityLabel="Cookette">
        Cookette<Text style={styles.wordmarkDot}>.</Text>
      </Text>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: spacing.xl, marginBottom: spacing.xxl },
  blob: {
    position: 'absolute',
    top: -84,
    right: -92,
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: colors.blush,
  },
  dot: {
    position: 'absolute',
    top: 38,
    right: 62,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.coral,
    opacity: 0.55,
  },
  wordmark: { ...typography.heading, color: colors.primary, letterSpacing: 0.3 },
  wordmarkDot: { color: colors.coral },
  title: { ...typography.title, color: colors.text, marginTop: spacing.xxl },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: spacing.sm, maxWidth: 300 },
});
