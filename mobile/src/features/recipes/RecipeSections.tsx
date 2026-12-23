import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, shadow, spacing, typography } from '../../theme';
import { ingredientCount } from './format';

type RecipeSectionsProps = {
  ingredients: string[];
  instructions: string;
};

/** The two cards of a recipe page, shared by your own recipes and the community ones. */
export function RecipeSections({ ingredients, instructions }: RecipeSectionsProps) {
  return (
    <>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Ingredients</Text>
        <Text style={styles.count}>{ingredientCount(ingredients.length)}</Text>
        {ingredients.map((ingredient, index) => (
          <View key={`${index}-${ingredient}`} style={styles.ingredientRow}>
            <View style={styles.bullet} />
            <Text style={styles.ingredient}>{ingredient}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Instructions</Text>
        <Text style={styles.instructions}>{instructions}</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    marginTop: spacing.xl,
    ...shadow,
  },
  sectionTitle: { ...typography.heading, color: colors.primaryPressed },
  count: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.xs + 1,
  },
  bullet: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.coral, marginTop: 8 },
  ingredient: { ...typography.body, color: colors.text, flex: 1 },
  instructions: { ...typography.body, color: colors.text, marginTop: spacing.md },
});
