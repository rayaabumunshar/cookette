import { useLocalSearchParams, useRouter } from 'expo-router';

import { updateRecipe } from '../../../src/api/recipes';
import type { RecipeInput } from '../../../src/api/types';
import { ErrorBanner, LoadingView, Screen } from '../../../src/components';
import { setFlash } from '../../../src/features/recipes/flash';
import { canRetry, loadErrorMessage } from '../../../src/features/recipes/loadError';
import { RecipeForm } from '../../../src/features/recipes/RecipeForm';
import { useRecipe } from '../../../src/features/recipes/useRecipe';

export default function EditRecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { recipe, error, retry } = useRecipe(String(id));

  const save = async (input: RecipeInput) => {
    await updateRecipe(String(id), input);
    setFlash('Changes saved');
    router.back(); // to the details screen, which reloads and shows the message
  };

  // Once the form is open it stays open: a later reload problem must not throw away what you typed.
  if (!recipe) {
    return (
      <Screen>
        {error === null ? (
          <LoadingView label="Loading recipe…" />
        ) : (
          <ErrorBanner
            message={loadErrorMessage(error)}
            onRetry={canRetry(error) ? retry : undefined}
          />
        )}
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <RecipeForm
        initialValues={recipe}
        published={recipe.status === 'PUBLISHED'}
        submitLabel="Save changes"
        onSubmit={save}
      />
    </Screen>
  );
}
