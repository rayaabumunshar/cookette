import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../../auth/AuthContext';
import { AppButton, ErrorBanner } from '../../components';
import { colors, spacing, typography } from '../../theme';
import { isAlreadySaved, tryRemove, trySave } from './saveStatus';

type SaveRecipeButtonProps = {
  recipeId: string;
  ownerId: string;
};

/**
 * Adds a community recipe to the user's Saved collection, or takes it out again. Not shown on the
 * user's own recipes.
 */
export function SaveRecipeButton({ recipeId, ownerId }: SaveRecipeButtonProps) {
  const { user } = useAuth();
  const canSave = user !== null && user.id !== ownerId;

  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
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

  const change = async (toSaved: boolean) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    const message = await (toSaved ? trySave : tryRemove)(recipeId);
    setBusy(false);
    setError(message);
    if (message === null) {
      setSaved(toSaved);
      setNotice(
        toSaved ? 'Added to your Saved collection.' : 'Removed from your Saved collection.',
      );
    }
  };

  return (
    <View style={styles.wrap}>
      {error ? <ErrorBanner message={error} /> : null}
      <AppButton
        title={saved ? 'Saved ✓' : 'Save recipe'}
        accessibilityLabel={saved ? 'Saved' : undefined}
        variant={saved ? 'secondary' : 'primary'}
        onPress={() => void change(true)}
        loading={busy && !saved}
        disabled={saved}
      />
      {saved ? (
        <AppButton
          title="Remove from Saved"
          variant="ghost"
          onPress={() => void change(false)}
          loading={busy}
        />
      ) : null}
      {notice ? (
        <Text style={styles.success} accessibilityLiveRegion="polite">
          {notice}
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
