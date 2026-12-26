import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { importLink, listImportedLinks } from '../../src/api/imports';
import type { ImportedLinkDTO } from '../../src/api/types';
import {
  AppButton,
  Badge,
  EmptyState,
  ErrorBanner,
  LoadingView,
  Screen,
  TextField,
} from '../../src/components';
import { ManualLinkSource } from '../../src/features/imports/ManualLinkSource';
import { colors, radius, shadow, spacing, typography } from '../../src/theme';
import { describeApiError } from '../../src/utils/apiErrors';

async function openLink(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Can't open this link", 'No app on this phone could open it.');
  }
}

function LinkRow({ link }: { link: ImportedLinkDTO }) {
  return (
    <Pressable
      onPress={() => void openLink(link.url)}
      accessibilityRole="link"
      accessibilityLabel={`Open ${link.url}`}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowTop}>
        <Badge label={link.sourcePlatform} tone="neutral" />
        <Text style={styles.date}>{new Date(link.createdAt).toLocaleDateString()}</Text>
      </View>
      <Text style={styles.url} numberOfLines={2}>
        {link.url}
      </Text>
    </Pressable>
  );
}

export default function LinksScreen() {
  const [links, setLinks] = useState<ImportedLinkDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [pasted, setPasted] = useState('');
  const [pasteError, setPasteError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLinks(await listImportedLinks());
      setError(null);
    } catch (failure) {
      setError(describeApiError(failure, []).banner);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const savePasted = async () => {
    if (saving) return;
    const link = new ManualLinkSource(pasted).getLink();
    if (!link) {
      setPasteError('Enter a valid http(s) link.');
      return;
    }

    setPasteError(undefined);
    setSaving(true);
    try {
      await importLink(link.url);
      setPasted('');
      await load();
    } catch (failure) {
      const { fields, banner } = describeApiError(failure, ['url']);
      setPasteError(fields.url ?? banner ?? undefined);
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <View>
      <Text style={styles.title} accessibilityRole="header">
        Links
      </Text>
      <TextField
        label="Paste a link"
        value={pasted}
        onChangeText={(text) => {
          setPasted(text);
          setPasteError(undefined);
        }}
        error={pasteError}
        keyboardType="url"
        autoCapitalize="none"
        returnKeyType="done"
        onSubmitEditing={() => void savePasted()}
        placeholder="https://"
      />
      <View style={styles.save}>
        <AppButton
          title="Save link"
          variant="secondary"
          onPress={() => void savePasted()}
          loading={saving}
        />
      </View>
      {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
    </View>
  );

  // With an error and no list yet, the banner in the header says it all.
  const empty = links ? (
    <EmptyState
      icon="link-outline"
      title="No links yet"
      body="Share a recipe from TikTok or Instagram to Cookette."
    />
  ) : error ? undefined : (
    <LoadingView />
  );

  return (
    <Screen padded={false}>
      <FlatList
        data={links ?? []}
        keyExtractor={(link) => link.id}
        renderItem={({ item }) => <LinkRow link={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        refreshing={refreshing}
        onRefresh={() => void refresh()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg },
  title: {
    ...typography.title,
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  save: { marginBottom: spacing.xl },
  row: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow,
  },
  rowPressed: { backgroundColor: colors.blush },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  date: { ...typography.caption, color: colors.textMuted },
  url: { ...typography.body, color: colors.text, marginTop: spacing.sm },
});
