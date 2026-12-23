import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { EmptyState, Screen } from '../../src/components';

// Placeholder until COOK-21 lists the user's recipes. For now it opens the new-recipe form.
export default function MyRecipesScreen() {
  const router = useRouter();

  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <EmptyState
          icon="heart"
          title="Your recipe box"
          body="Add your first recipe and it will live here, private until you decide to share it."
          actionLabel="Add a recipe"
          onAction={() => router.push('/recipes/new')}
        />
      </View>
    </Screen>
  );
}
