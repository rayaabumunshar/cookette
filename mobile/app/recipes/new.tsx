import { useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { createRecipe } from '../../src/api/recipes';
import type { RecipeInput } from '../../src/api/types';
import { Screen } from '../../src/components';
import { RecipeForm } from '../../src/features/recipes/RecipeForm';
import { colors, spacing, typography } from '../../src/theme';

export default function NewRecipeScreen() {
  const router = useRouter();

  const save = async (input: RecipeInput) => {
    const recipe = await createRecipe(input);
    // Replace the form with the new recipe, so Back returns to My Recipes (which reloads and lists it).
    router.replace(`/recipes/${recipe.id}`);
  };

  return (
    <Screen scroll>
      <Text style={styles.subtitle}>Write it down while it&apos;s fresh.</Text>
      <RecipeForm submitLabel="Save recipe" onSubmit={save} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { ...typography.body, color: colors.textMuted, marginBottom: spacing.xl },
});
