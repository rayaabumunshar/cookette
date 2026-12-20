import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, BrandHeader, ErrorBanner, Screen, TextField } from '../../src/components';
import { useAuth } from '../../src/auth/AuthContext';
import { spacing } from '../../src/theme';
import { describeApiError } from '../../src/utils/apiErrors';
import {
  validateRegisterForm,
  type FieldErrors,
  type RegisterFormField,
  type RegisterFormValues,
} from '../../src/utils/validation';

// Fields the server can report errors for (the confirmation never leaves the phone).
const SERVER_FIELDS = ['displayName', 'email', 'password'] as const;

const EMPTY_VALUES: RegisterFormValues = {
  displayName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();

  const [values, setValues] = useState<RegisterFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors<RegisterFormField>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Typing in a field clears that field's error.
  const change = (field: RegisterFormField) => (text: string) => {
    setValues((current) => ({ ...current, [field]: text }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async () => {
    if (submitting) return;
    setBanner(null);

    const clientErrors = validateRegisterForm(values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      // displayName, email and password only: the confirmation is not sent.
      await register({
        displayName: values.displayName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      // The route guard in app/_layout.tsx moves a signed-in user off this screen.
    } catch (error) {
      const described = describeApiError(error, SERVER_FIELDS);
      setErrors(described.fields);
      setBanner(described.banner);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen scroll>
      <BrandHeader
        title="Create your account"
        subtitle="Keep your recipes, share the ones you love."
      />

      {banner ? <ErrorBanner message={banner} /> : null}

      <TextField
        label="Name"
        value={values.displayName}
        onChangeText={change('displayName')}
        error={errors.displayName}
        autoCapitalize="words"
        autoComplete="name"
        returnKeyType="next"
        placeholder="Your name"
      />
      <TextField
        label="Email"
        value={values.email}
        onChangeText={change('email')}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        returnKeyType="next"
        placeholder="you@example.com"
      />
      <TextField
        label="Password"
        value={values.password}
        onChangeText={change('password')}
        error={errors.password}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="password-new"
        returnKeyType="next"
        placeholder="8+ characters, a letter and a number"
      />
      <TextField
        label="Confirm password"
        value={values.confirmPassword}
        onChangeText={change('confirmPassword')}
        error={errors.confirmPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="password-new"
        returnKeyType="done"
        onSubmitEditing={submit}
      />

      <View style={styles.action}>
        <AppButton title="Create account" onPress={submit} loading={submitting} />
      </View>

      <View style={styles.footer}>
        <AppButton
          title="Already have an account? Log in"
          variant="ghost"
          disabled={submitting}
          onPress={() => router.replace('/(auth)/login')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  action: { marginTop: spacing.sm },
  footer: { marginTop: spacing.lg, alignItems: 'center' },
});
