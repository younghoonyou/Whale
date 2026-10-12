import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { FormField } from '../../../components/common/FormField';
import { MOCK_AUTH } from '../../../config/api';
import {
  getApiErrorMessage,
  loginWithPassword,
  loginWithSocial,
  type SessionUser,
} from '../../../api/auth';
import { OnboardingButton } from '../../onboarding/components/OnboardingButton';
import { AppleIcon } from '../components/AppleIcon';
import { GoogleIcon } from '../components/GoogleIcon';
import { SocialLoginButton } from '../components/SocialLoginButton';

interface LoginScreenProps {
  onBack: () => void;
  onAuthenticated: (user: SessionUser) => void;
  onCreateAccount: () => void;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function LoginScreen({
  onBack,
  onAuthenticated,
  onCreateAccount,
}: LoginScreenProps) {
  const [email, setEmail] = useState(__DEV__ ? MOCK_AUTH.learnerEmail : '');
  const [password, setPassword] = useState(
    __DEV__ ? MOCK_AUTH.learnerPassword : '',
  );
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  const submitPassword = async () => {
    const nextEmailError = isValidEmail(email)
      ? undefined
      : 'Enter a valid email address.';
    const nextPasswordError = password
      ? undefined
      : 'Enter your password.';
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setFormError(undefined);
    if (nextEmailError || nextPasswordError || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const session = await loginWithPassword(email, password);
      onAuthenticated(session.user);
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, 'Unable to log in. Please try again.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const submitSocial = async (provider: 'google' | 'apple') => {
    if (submitting) {
      return;
    }
    setFormError(undefined);
    setSubmitting(true);
    try {
      const identityToken =
        provider === 'google' ? MOCK_AUTH.googleToken : MOCK_AUTH.appleToken;
      const session = await loginWithSocial(provider, identityToken);
      onAuthenticated(session.user);
    } catch (error) {
      setFormError(
        getApiErrorMessage(
          error,
          'Social sign-in is unavailable right now.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-surface"
    >
      <View className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-ambient opacity-50" />
      <View className="absolute -bottom-16 -right-10 h-56 w-56 rounded-full bg-primary-soft opacity-70" />
      <ScrollView
        bounces={false}
        contentContainerClassName="flex-grow"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content flex-1 self-center px-5 pb-8 pt-6">
          <Pressable
            accessibilityLabel="Back"
            accessibilityRole="button"
            className="mb-8 h-11 w-11 items-center justify-center rounded-full bg-surface-secondary"
            onPress={onBack}
          >
            <Text className="text-lg text-text-brand">←</Text>
          </Pressable>

          <Text
            accessibilityRole="header"
            className="text-[32px] font-bold leading-10 tracking-[-0.64px] text-text-brand"
          >
            Welcome back
          </Text>
          <Text className="mt-2 max-w-[320px] text-base leading-6 text-text-muted">
            Log in to book coaches, join group sessions, and manage your
            training.
          </Text>

          <View className="mt-8 gap-3">
            <SocialLoginButton
              disabled={submitting}
              icon={<GoogleIcon />}
              label="Continue with Google"
              onPress={() => {
                void submitSocial('google');
              }}
            />
            <SocialLoginButton
              disabled={submitting}
              icon={<AppleIcon />}
              label="Continue with Apple"
              onPress={() => {
                void submitSocial('apple');
              }}
            />
          </View>

          <View className="flex-row items-center gap-4 py-6">
            <View className="h-px flex-1 bg-border-light" />
            <Text className="text-xs leading-4 text-text-muted">
              or log in with email
            </Text>
            <View className="h-px flex-1 bg-border-light" />
          </View>

          <View className="gap-4">
            <FormField
              autoCapitalize="none"
              autoCorrect={false}
              error={emailError}
              iconName="email-outline"
              keyboardType="email-address"
              label="Email"
              onChangeText={value => {
                setEmail(value);
                setEmailError(undefined);
              }}
              placeholder="you@email.com"
              returnKeyType="next"
              value={email}
            />
            <FormField
              autoCapitalize="none"
              error={passwordError}
              iconName="lock-outline"
              label="Password"
              onChangeText={value => {
                setPassword(value);
                setPasswordError(undefined);
              }}
              onSubmitEditing={() => {
                void submitPassword();
              }}
              placeholder="Enter your password"
              returnKeyType="done"
              secureTextEntry
              value={password}
            />
            {formError ? (
              <Text className="text-sm leading-5 text-alert">{formError}</Text>
            ) : null}
            {__DEV__ ? (
              <Text className="text-xs leading-5 text-text-secondary">
                Development uses mock accounts until Cognito is connected.
                Learner {MOCK_AUTH.learnerEmail} / coach {MOCK_AUTH.coachEmail}.
              </Text>
            ) : null}
            <OnboardingButton
              disabled={submitting}
              label={submitting ? 'Logging in…' : 'Log in'}
              onPress={() => {
                void submitPassword();
              }}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            className="mt-6 items-center"
            disabled={submitting}
            onPress={onCreateAccount}
          >
            <Text className="text-sm leading-5 text-text-muted">
              New to Whale?{' '}
              <Text className="font-semibold text-text-brand">Get started</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
