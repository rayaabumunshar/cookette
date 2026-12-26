import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PublicRecipeDTO } from '../../api/types';
import { colors, radius, shadow, spacing, typography } from '../../theme';
import { formatDate, ingredientCount } from '../recipes/format';
import { Avatar } from './Avatar';
import { RecipeCover } from './RecipeCover';

const CHIPS = 3;

/** One published recipe, shown like a post: who, a cover, a taste of the recipe. */
export function PostCard({ recipe, onPress }: { recipe: PublicRecipeDTO; onPress: () => void }) {
  const date = formatDate(recipe.publishedAt ?? recipe.createdAt);
  const extra = recipe.ingredients.length - CHIPS;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[
        `${recipe.title}, by ${recipe.ownerName}`,
        recipe.caption,
        ingredientCount(recipe.ingredients.length),
      ]
        .filter(Boolean)
        .join(', ')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.author}>
        <Avatar name={recipe.ownerName} />
        <View style={styles.authorText}>
          <Text style={styles.name} numberOfLines={1}>
            {recipe.ownerName}
          </Text>
          {date ? <Text style={styles.date}>{date}</Text> : null}
        </View>
      </View>

      {recipe.caption ? (
        <Text style={styles.caption} numberOfLines={4}>
          {recipe.caption}
        </Text>
      ) : null}

      <RecipeCover id={recipe.id} title={recipe.title} />

      <View style={styles.chips}>
        {recipe.ingredients.slice(0, CHIPS).map((ingredient, index) => (
          <View key={`${index}-${ingredient}`} style={styles.chip}>
            <Text style={styles.chipText} numberOfLines={1}>
              {ingredient}
            </Text>
          </View>
        ))}
        {extra > 0 ? (
          <View style={styles.chip}>
            <Text style={styles.chipText}>+{extra} more</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.preview} numberOfLines={2}>
        {recipe.instructions}
      </Text>

      <View style={styles.footer}>
        <Text style={styles.footerText}>See the recipe</Text>
        <Ionicons name="arrow-forward" size={18} color={colors.primaryPressed} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadow,
  },
  pressed: { transform: [{ scale: 0.99 }] },
  author: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  authorText: { flex: 1 },
  name: { ...typography.label, fontSize: 16, color: colors.text },
  date: { ...typography.caption, color: colors.textMuted },
  caption: { ...typography.body, color: colors.text, marginBottom: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  chip: {
    maxWidth: '100%',
    backgroundColor: colors.blush,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  chipText: { ...typography.caption, color: colors.primaryPressed },
  preview: { ...typography.body, color: colors.text, marginTop: spacing.md },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  footerText: { ...typography.label, color: colors.primaryPressed },
});
