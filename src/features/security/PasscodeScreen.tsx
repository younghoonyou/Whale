import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../theme/tokens';
import { TaskHeader } from '../../components/navigation/TaskHeader';
import { changePasscode, verifyPasscode } from './passcode';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'delete'],
] as const;

export function PasscodeScreen({
  mode,
  onSubmit,
  onBack,
}: {
  mode: 'setup' | 'unlock' | 'change';
  onSubmit: (pin: string) => Promise<void>;
  onBack?: () => void;
}) {
  const [step, setStep] = useState<'current' | 'new' | 'confirm'>(
    mode === 'change' ? 'current' : 'new',
  );
  const [digits, setDigits] = useState('');
  const [first, setFirst] = useState('');
  const current = useRef('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const alive = useRef(true);
  const shakeOffset = useRef(new Animated.Value(0)).current;
  const shake = useCallback(() => {
    shakeOffset.setValue(0);
    Animated.sequence([
      Animated.timing(shakeOffset, {
        toValue: -10,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.timing(shakeOffset, {
        toValue: 10,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.timing(shakeOffset, {
        toValue: -8,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.timing(shakeOffset, {
        toValue: 8,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.timing(shakeOffset, {
        toValue: 0,
        duration: 55,
        useNativeDriver: true,
      }),
    ]).start();
  }, [shakeOffset]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      current.current = '';
    };
  }, []);
  const submit = useCallback(async () => {
    if (digits.length !== 6 || submitting.current) {
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      if (mode === 'unlock') {
        await onSubmit(digits);
      } else if (step === 'current') {
        await verifyPasscode(digits);
        if (!alive.current) {
          return;
        }
        current.current = digits;
        setStep('new');
      } else if (step === 'new') {
        setFirst(digits);
        setStep('confirm');
      } else if (digits !== first) {
        setError('Passwords do not match. Enter your new password again.');
        shake();
        setFirst('');
        setStep('new');
      } else if (mode === 'change') {
        await changePasscode(current.current, digits);
        if (alive.current) {
          await onSubmit(digits);
        }
      } else {
        await onSubmit(digits);
      }
    } catch (cause) {
      if (alive.current) {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Unable to continue. Please try again.',
        );
        shake();
      }
    } finally {
      if (alive.current) {
        setDigits('');
        setBusy(false);
      }
      submitting.current = false;
    }
  }, [digits, first, mode, onSubmit, shake, step]);
  useEffect(() => {
    if (mode === 'unlock' && digits.length === 6) {
      void submit();
    }
  }, [digits, mode, submit]);
  const title =
    mode === 'unlock'
      ? 'Welcome back.'
      : step === 'current'
      ? 'Your current password.'
      : step === 'confirm'
      ? 'One more time.'
      : mode === 'change'
      ? 'A fresh start.'
      : 'Make Whale yours.';
  const subtitle =
    mode === 'unlock'
      ? 'Enter your six-digit password to unlock Whale.'
      : step === 'current'
      ? 'Verify your six-digit app password to continue.'
      : step === 'confirm'
      ? 'Re-enter your six-digit password to confirm.'
      : 'Create a six-digit password to keep your app private.';
  return (
    <View style={s.page}>
      {onBack ? (
        <TaskHeader title="Change Password" onBack={onBack} />
      ) : (
        <Text style={s.brand}>Whale</Text>
      )}
      <ScrollView
        contentContainerStyle={s.content}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[s.panel, { transform: [{ translateX: shakeOffset }] }]}
        >
          <View style={s.icon}>
            <Icon
              name={mode === 'unlock' ? 'lock-outline' : 'shield-lock-outline'}
              size={30}
              color={colors.primary}
            />
          </View>
          <Text style={s.eyebrow}>
            {mode === 'unlock'
              ? 'APP LOCK'
              : mode === 'change'
              ? 'PASSWORD & SECURITY'
              : 'SET UP YOUR PASSWORD'}
          </Text>
          <Text style={s.title}>{title}</Text>
          <Text style={s.subtitle}>{subtitle}</Text>
          <View
            accessibilityLabel={`${digits.length} of 6 digits entered`}
            style={s.dots}
          >
            {Array.from({ length: 6 }, (_, index) => (
              <View
                key={index}
                style={[s.dot, index < digits.length && s.filled]}
              />
            ))}
          </View>
          <Text accessibilityRole={error ? 'alert' : 'text'} style={s.error}>
            {error || ' '}
          </Text>
        </Animated.View>
        <View style={s.keypad}>
          {KEYPAD_ROWS.map((row, rowIndex) => (
            <View key={`row-${rowIndex}`} style={s.keypadRow}>
              {row.map((digit, columnIndex) =>
                digit ? (
                  <View key={digit} style={s.keySlot}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        digit === 'delete' ? 'Delete digit' : `Digit ${digit}`
                      }
                      accessibilityState={{ disabled: busy }}
                      disabled={busy}
                      style={({ pressed }) => [
                        s.key,
                        pressed && s.keyPressed,
                        busy && s.keyDisabled,
                      ]}
                      onPress={() =>
                        setDigits(value =>
                          digit === 'delete'
                            ? value.slice(0, -1)
                            : value.length < 6
                            ? value + digit
                            : value,
                        )
                      }
                    >
                      {digit === 'delete' ? (
                        <Icon
                          name="backspace-outline"
                          size={23}
                          color={colors.primary}
                        />
                      ) : (
                        <Text style={s.number}>{digit}</Text>
                      )}
                    </Pressable>
                  </View>
                ) : (
                  <View
                    key={`spacer-${rowIndex}-${columnIndex}`}
                    style={s.keySlot}
                  />
                ),
              )}
            </View>
          ))}
        </View>
        {mode === 'unlock' ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              step === 'confirm' ? 'Save password' : 'Continue'
            }
            accessibilityState={{ disabled: busy || digits.length !== 6 }}
            disabled={busy || digits.length !== 6}
            onPress={submit}
            style={[s.button, (busy || digits.length !== 6) && s.disabled]}
          >
            <Text style={s.buttonText}>
              {busy
                ? 'Please wait…'
                : step === 'confirm'
                ? 'Save password'
                : 'Continue'}
            </Text>
          </Pressable>
        )}
        <Text style={s.footer}>
          Six digits. Just for you.{'\n'}Required every time you return to the
          app.
        </Text>
      </ScrollView>
    </View>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  brand: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 20,
    letterSpacing: -0.4,
    textAlign: 'center',
    paddingTop: 20,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 28,
    maxWidth: 448,
    width: '100%',
    alignSelf: 'center',
  },
  panel: {
    alignItems: 'center',
    width: '100%',
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 24,
    backgroundColor: colors.ambient,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  eyebrow: {
    fontSize: 10,
    color: colors.link,
    letterSpacing: 2,
    fontWeight: '800',
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.primary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 8,
    maxWidth: 300,
  },
  dots: {
    flexDirection: 'row',
    gap: 14,
    paddingTop: 24,
    paddingBottom: 8,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1.25,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  filled: { backgroundColor: colors.primary, borderColor: colors.primary },
  error: {
    minHeight: 32,
    color: colors.alert,
    fontSize: 12,
    textAlign: 'center',
    paddingTop: 6,
  },
  keypad: {
    width: '100%',
    maxWidth: 312,
    gap: 10,
  },
  keypadRow: {
    flexDirection: 'row',
    width: '100%',
  },
  keySlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  key: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  number: {
    fontSize: 25,
    lineHeight: 30,
    color: colors.primary,
    fontWeight: '600',
  },
  keyPressed: {
    backgroundColor: colors.ambient,
    borderColor: colors.accent,
    transform: [{ scale: 0.96 }],
  },
  keyDisabled: { opacity: 0.5 },
  button: {
    marginTop: 22,
    borderRadius: 16,
    minHeight: 52,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 312,
    alignItems: 'center',
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 3,
  },
  disabled: { opacity: 0.4 },
  buttonText: { color: colors.surface, fontSize: 15, fontWeight: '700' },
  footer: {
    marginTop: 14,
    textAlign: 'center',
    color: colors.textSubtle,
    fontSize: 12,
    lineHeight: 17,
  },
});
