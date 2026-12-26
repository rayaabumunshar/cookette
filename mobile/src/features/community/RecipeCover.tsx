import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../../theme';
import { COVERS, pick } from './look';

/** The "picture" of a post: a soft drawn cover with the recipe's name (recipes have no photos). */
export function RecipeCover({ id, title }: { id: string; title: string }) {
  const cover = pick(id, COVERS);
  return (
    <View style={[styles.cover, { backgroundColor: cover.background }]}>
      <View style={[styles.bubble, styles.bubbleTop, { backgroundColor: cover.bubble }]} />
      <View style={[styles.bubble, styles.bubbleBottom, { backgroundColor: cover.bubble }]} />
      <View style={styles.iconCircle}>
        <Ionicons name={cover.icon} size={30} color={colors.primary} />
      </View>
      <Text style={styles.title} numberOfLines={3}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    minHeight: 190,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    overflow: 'hidden',
  },
  bubble: { position: 'absolute', borderRadius: 999 },
  bubbleTop: { width: 130, height: 130, top: -48, right: -34 },
  bubbleBottom: { width: 96, height: 96, bottom: -40, left: -26 },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { ...typography.heading, color: colors.text, textAlign: 'center' },
});
