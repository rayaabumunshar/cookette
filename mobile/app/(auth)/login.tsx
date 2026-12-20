import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton, ErrorBanner, Screen, TextField } from '../../src/components';
import { useAuth } from '../../src/auth/AuthContext';
import { colors, spacing, typography } from '../../src/theme';
import { describeApiError } from '../../src/utils/apiErrors';
import { validateLogin, type FieldErrors } from '../../src/utils/validation';

type LoginField = 'email' | 'password';

// Fields the server can report errors for.
const SERVER_FIELDS = ['email', 'password'] as const;

export default function LoginScreen() {
  const { signIn } = useAuth();
  const router = useRouter();

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<LoginField>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Typing in a field clears that field's error.
  const change = (field: LoginField) => (text: string) => {
    setValues((current) => ({ ...current, [field]: text }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async () => {
    if (submitting) return;
    setBanner(null);

    const clientErrors = validateLogin(values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await signIn({ email: values.email.trim().toLowerCase(), password: values.password });
      router.replace('/(tabs)/my-recipes');
    } catch (error) {
      // A wrong email or password is a 401 INVALID_CREDENTIALS: the server's message becomes the banner.
      const described = describeApiError(error, SERVER_FIELDS);
      setErrors(described.fields);
      setBanner(described.banner);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Welcome back
        </Text>
        <Text style={styles.tagline}>Log in to your recipe box.</Text>
      </View>

      {banner ? <ErrorBanner message={banner} /> : null}

      <TextField
        label="Email"
        value={values.email}
        onChangeText={change('email')}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        placeholder="you@example.com"
      />
      <TextField
        label="Password"
        value={values.password}
        onChangeText={change('password')}
        error={errors.password}
        secureTextEntry
        autoCapitalize="none"
      />

      <AppButton title="Log in" onPress={submit} loading={submitting} />

      <View style={styles.footer}>
        <AppButton
          title="New to Cookette? Create an account"
          variant="ghost"
          disabled={submitting}
          onPress={() => router.replace('/(auth)/register')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: spacing.xl, marginBottom: spacing.xl },
  title: { ...typography.title, color: colors.text },
  tagline: { ...typography.body, color: colors.textMuted, marginTop: spacing.xs },
  footer: { marginTop: spacing.lg, alignItems: 'center' },
});
