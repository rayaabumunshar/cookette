import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../../auth/AuthContext';
import { AppButton, ErrorBanner } from '../../components';
import { colors, spacing, typography } from '../../theme';
import { isAlreadySaved, trySave } from './saveStatus';

type SaveRecipeButtonProps = {
  recipeId: string;
  ownerId: string;
};

/** Adds a community recipe to the user's Saved collection. Not shown on the user's own recipes. */
export function SaveRecipeButton({ recipeId, ownerId }: SaveRecipeButtonProps) {
  const { user } = useAuth();
  const canSave = user !== null && user.id !== ownerId;

  const [saved, setSaved] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canSave) return;
    let active = true;
    void isAlreadySaved(recipeId).then((found) => {
      if (active && found) setSaved(true);
    });
    return () => {
      active = false;
    };
  }, [canSave, recipeId]);

  if (!canSave) return null;

  const save = async () => {
    setError(null);
    setSaving(true);
    const message = await trySave(recipeId);
    setSaving(false);
    setError(message);
    if (message === null) {
      setSaved(true);
      setJustSaved(true);
    }
  };

  return (
    <View style={styles.wrap}>
      {error ? <ErrorBanner message={error} /> : null}
      <AppButton
        title={saved ? 'Saved ✓' : 'Save recipe'}
        accessibilityLabel={saved ? 'Saved' : undefined}
        variant={saved ? 'secondary' : 'primary'}
        onPress={() => void save()}
        loading={saving}
        disabled={saved}
      />
      {justSaved ? (
        <Text style={styles.success} accessibilityLiveRegion="polite">
          Added to your Saved collection.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.lg },
  success: {
    ...typography.caption,
    color: colors.success,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
