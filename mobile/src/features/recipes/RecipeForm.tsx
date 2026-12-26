import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RecipeInput } from '../../api/types';
import { AppButton, ErrorBanner, TextField } from '../../components';
import { colors, radius, spacing, typography } from '../../theme';
import { describeApiError } from '../../utils/apiErrors';
import { parseIngredients, validateRecipe, type FieldErrors } from '../../utils/validation';

type RecipeField = 'title' | 'ingredients' | 'instructions';

// Fields the server can report errors for.
const SERVER_FIELDS = ['title', 'ingredients', 'instructions'] as const;

type RecipeFormProps = {
  /** Pre-filled values, used by the edit screen. */
  initialValues?: RecipeInput;
  submitLabel: string;
  /** True when editing a recipe that is already in the community, so the note says so. */
  published?: boolean;
  /** Saves the recipe. Throw (reject) to show an error; the form reads the field messages from it. */
  onSubmit: (input: RecipeInput) => Promise<void>;
};

export function RecipeForm({
  initialValues,
  submitLabel,
  published = false,
  onSubmit,
}: RecipeFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [ingredientsText, setIngredientsText] = useState(
    initialValues?.ingredients.join('\n') ?? '',
  );
  const [instructions, setInstructions] = useState(initialValues?.instructions ?? '');
  const [errors, setErrors] = useState<FieldErrors<RecipeField>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Typing in a field clears that field's error.
  const clear = (field: RecipeField) =>
    setErrors((current) => ({ ...current, [field]: undefined }));

  const count = parseIngredients(ingredientsText).length;
  const ingredientsHint =
    count === 0 ? 'One ingredient per line.' : `One per line · ${count} added`;

  const submit = async () => {
    if (submitting) return;
    setBanner(null);

    const input: RecipeInput = {
      title: title.trim(),
      ingredients: parseIngredients(ingredientsText),
      instructions: instructions.trim(),
    };

    const clientErrors = validateRecipe(input);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit(input);
    } catch (error) {
      const described = describeApiError(error, SERVER_FIELDS);
      setErrors(described.fields);
      setBanner(described.banner);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View>
      {banner ? <ErrorBanner message={banner} /> : null}

      <TextField
        label="Title"
        value={title}
        onChangeText={(text) => {
          setTitle(text);
          clear('title');
        }}
        error={errors.title}
        autoCapitalize="sentences"
        returnKeyType="next"
        placeholder="Grandma's pink lemonade cake"
      />
      <TextField
        label="Ingredients"
        value={ingredientsText}
        onChangeText={(text) => {
          setIngredientsText(text);
          clear('ingredients');
        }}
        error={errors.ingredients}
        hint={ingredientsHint}
        multiline
        autoCapitalize="none"
        placeholder={'2 cups flour\n1 cup sugar\n3 eggs'}
      />
      <TextField
        label="Instructions"
        value={instructions}
        onChangeText={(text) => {
          setInstructions(text);
          clear('instructions');
        }}
        error={errors.instructions}
        multiline
        autoCapitalize="sentences"
        placeholder="Mix the dry ingredients, then fold in the eggs…"
      />

      <View style={styles.privacy} accessibilityRole="text">
        <Ionicons
          name={published ? 'earth' : 'lock-closed'}
          size={16}
          color={colors.primaryPressed}
        />
        <Text style={styles.privacyText}>
          {published ? 'Changes show in the community' : 'Private until you publish it'}
        </Text>
      </View>

      <AppButton title={submitLabel} onPress={submit} loading={submitting} />
    </View>
  );
}

const styles = StyleSheet.create({
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: spacing.sm,
    backgroundColor: colors.blush,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  privacyText: { ...typography.label, color: colors.primaryPressed },
});
