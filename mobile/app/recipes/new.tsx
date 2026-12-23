import { useRouter } from 'expo-router';
import { Alert, StyleSheet, Text } from 'react-native';

import { createRecipe } from '../../src/api/recipes';
import type { RecipeInput } from '../../src/api/types';
import { Screen } from '../../src/components';
import { RecipeForm } from '../../src/features/recipes/RecipeForm';
import { colors, spacing, typography } from '../../src/theme';

export default function NewRecipeScreen() {
  const router = useRouter();

  const save = async (input: RecipeInput) => {
    await createRecipe(input);
    // The recipe details screen arrives with COOK-21; until then, go back to My Recipes.
    router.replace('/(tabs)/my-recipes');
    Alert.alert('Recipe saved', 'It stays private until you publish it.');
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
