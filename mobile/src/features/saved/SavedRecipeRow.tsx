import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import type { SavedRecipeDTO } from '../../api/types';
import { RecipeCard } from '../../components';
import { colors, radius, spacing, touch } from '../../theme';
import { savedMeta } from './format';

type SavedRecipeRowProps = {
  saved: SavedRecipeDTO;
  onOpen: () => void;
  onRemove: () => void;
};

/** A saved recipe with its Remove button. The button sits beside the card, so screen readers reach both. */
export function SavedRecipeRow({ saved, onOpen, onRemove }: SavedRecipeRowProps) {
  const { recipe } = saved;
  return (
    <View style={styles.row}>
      <View style={styles.card}>
        <RecipeCard
          title={recipe.title}
          subtitle={`by ${recipe.ownerName}`}
          meta={savedMeta(saved)}
          onPress={onOpen}
        />
      </View>
      <Pressable
        onPress={onRemove}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${recipe.title} from Saved`}
        style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
      >
        <Ionicons name="trash-outline" size={22} color={colors.danger} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  card: { flex: 1 },
  // The card has this margin below it, so the button needs it too to stay centred on the card.
  remove: {
    width: touch.minHeight,
    height: touch.minHeight,
    marginBottom: spacing.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.blush },
});
