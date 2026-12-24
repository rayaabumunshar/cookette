import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { getRecipe } from '../../api/recipes';
import type { RecipeDTO } from '../../api/types';

/** Loads one of your recipes, again each time the screen comes into view so it is never stale. */
export function useRecipe(id: string) {
  const [recipe, setRecipe] = useState<RecipeDTO | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    try {
      setRecipe(await getRecipe(id));
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const retry = () => {
    setError(null);
    void load();
  };

  return { recipe, setRecipe, error, retry };
}
