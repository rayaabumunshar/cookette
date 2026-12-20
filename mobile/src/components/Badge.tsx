import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../theme';

export type BadgeTone = 'private' | 'published' | 'neutral';

type BadgeProps = {
  label: string;
  tone: BadgeTone;
};

// PRIVATE = lavender, PUBLISHED = success green, neutral (platform names) = blush.
const TONES: Record<BadgeTone, { background: string; text: string }> = {
  private: { background: colors.lavender, text: colors.lavenderText },
  published: { background: colors.successBg, text: colors.success },
  neutral: { background: colors.blush, text: colors.text },
};

export function Badge({ label, tone }: BadgeProps) {
  const t = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.background }]}>
      <Text style={[styles.label, { color: t.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
  },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.4 },
});
