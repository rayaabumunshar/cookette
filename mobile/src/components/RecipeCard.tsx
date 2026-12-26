import Ionicons from '@expo/vector-icons/Ionicons';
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
      <View style={styles.body}>
        {badge ? <Badge label={badge.label} tone={badge.tone} /> : null}
        <Text style={[styles.title, badge && styles.titleAfterBadge]} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: touch.minHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow,
  },
  pressed: { backgroundColor: colors.blush, transform: [{ scale: 0.99 }] },
  body: { flex: 1 },
  title: { ...typography.heading, color: colors.text },
  titleAfterBadge: { marginTop: spacing.sm },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: spacing.xs },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
});
