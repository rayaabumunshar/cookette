import Constants from 'expo-constants';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { AppButton, Badge, Screen } from '../../src/components';
import { useAuth } from '../../src/auth/AuthContext';
import { colors, radius, shadow, spacing, typography } from '../../src/theme';

export default function AccountScreen() {
  const { user, signOut } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  if (!user) return null; // The route guard sends signed-out users to Login.

  const initial = user.displayName.trim().charAt(0).toUpperCase() || '?';
  const isAdmin = user.role === 'ADMIN';

  const logOut = async () => {
    setLoggingOut(true);
    // Ends the session on the server (ignoring network errors) and deletes the stored token.
    // The route guard then returns the app to the Login screen.
    await signOut();
    setLoggingOut(false);
  };

  const confirmLogOut = () => {
    Alert.alert('Log out?', 'You will need to log in again to see your recipes.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => void logOut() },
    ]);
  };

  return (
    <Screen scroll>
      <Text style={styles.title} accessibilityRole="header">
        Account
      </Text>

      <View style={styles.card}>
        <View style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no">
          <Text style={styles.avatarLetter}>{initial}</Text>
        </View>
        <Text style={styles.name}>{user.displayName}</Text>
        <Text style={styles.email}>{user.email}</Text>
        <View style={styles.badge}>
          <Badge
            label={isAdmin ? 'ADMINISTRATOR' : 'REGULAR USER'}
            tone={isAdmin ? 'published' : 'neutral'}
          />
        </View>
      </View>

      <AppButton title="Log out" variant="secondary" onPress={confirmLogOut} loading={loggingOut} />

      <Text style={styles.version}>Cookette {Constants.expoConfig?.version ?? ''}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.title,
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  card: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xl,
    ...shadow,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.blush,
    borderWidth: 2,
    borderColor: colors.pink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  avatarLetter: { ...typography.title, color: colors.primaryPressed },
  name: { ...typography.heading, color: colors.text, textAlign: 'center' },
  email: {
    ...typography.body,
    color: colors.textMuted,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  badge: { marginTop: spacing.lg },
  version: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});
