import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, shadow, spacing, touch, typography } from '../theme';
import { Badge, type BadgeTone } from './Badge';

type RecipeCardProps = {
  title: string;
  subtitle?: string;
  meta?: string;
  badge?: { label: string; tone: BadgeTone };
  onPress: () => void;
};

export function RecipeCard({ title, subtitle, meta, badge, onPress }: RecipeCardProps) {
  const spoken = [title, subtitle, meta, badge?.label].filter(Boolean).join(', ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {badge ? <Badge label={badge.label} tone={badge.tone} /> : null}
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {meta ? <Text style={styles.meta}>{meta}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: touch.minHeight,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow,
  },
  pressed: { backgroundColor: colors.blush },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  title: { ...typography.heading, color: colors.text, flex: 1 },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: spacing.xs },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
});
