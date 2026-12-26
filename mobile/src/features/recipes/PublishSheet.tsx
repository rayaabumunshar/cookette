import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppButton, ErrorBanner, TextField } from '../../components';
import { colors, radius, spacing, typography } from '../../theme';
import { loadErrorMessage } from './loadError';

export const STORY_MAX = 500;

type PublishSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Publishes with the story. Reject to keep the sheet open and show the error. */
  onPublish: (story: string) => Promise<void>;
};

/** The box that slides up when you share a recipe: say something about it, then publish. */
export function PublishSheet({ visible, onClose, onPublish }: PublishSheetProps) {
  const [story, setStory] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  const close = () => {
    if (publishing) return;
    setError(null);
    onClose();
  };

  const publish = async () => {
    setPublishing(true);
    setError(null);
    try {
      await onPublish(story);
    } catch (e) {
      setError(loadErrorMessage(e));
    } finally {
      setPublishing(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Pressable
          style={styles.scrim}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled" bounces={false}>
            <View style={styles.handle} />
            <Text style={styles.title} accessibilityRole="header">
              Share your recipe
            </Text>
            <Text style={styles.body}>
              Everyone in the community will see it, with your name. It can&apos;t be made private
              again, but you can delete it.
            </Text>

            {error ? <ErrorBanner message={error} /> : null}

            <TextField
              label="Your story (optional)"
              value={story}
              onChangeText={setStory}
              multiline
              maxLength={STORY_MAX}
              autoCapitalize="sentences"
              placeholder="I made this for the weekend and it was lovely…"
              hint={`${story.length} / ${STORY_MAX}`}
            />

            <View style={styles.actions}>
              <AppButton title="Publish" onPress={publish} loading={publishing} />
              <AppButton title="Not yet" variant="ghost" onPress={close} />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.text, opacity: 0.45 },
  sheet: {
    maxHeight: '90%',
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.pink,
    marginBottom: spacing.lg,
  },
  title: { ...typography.heading, color: colors.text },
  body: {
    ...typography.body,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  actions: { gap: spacing.sm },
});
