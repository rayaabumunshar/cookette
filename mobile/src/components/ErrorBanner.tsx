import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../theme';
import { AppButton } from './AppButton';

type ErrorBannerProps = {
  message: string;
  onRetry?: () => void;
};

export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <View style={styles.banner} accessibilityRole="alert">
      <View style={styles.row}>
        <Ionicons name="alert-circle" size={22} color={colors.danger} />
        <Text style={styles.message}>{message}</Text>
      </View>
      {onRetry ? (
        <View style={styles.retry}>
          <AppButton title="Try again" onPress={onRetry} variant="secondary" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.blush,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  message: { ...typography.body, color: colors.danger, flex: 1 },
  retry: { marginTop: spacing.md, alignSelf: 'flex-start' },
});
