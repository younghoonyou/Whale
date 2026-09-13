import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AppState,
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '../../theme/tokens';
import { createPasscode, hasPasscode, verifyPasscode } from './passcode';
import { PasscodeScreen } from './PasscodeScreen';

const LockContext = createContext({ locked: true });
export const useAppLock = () => useContext(LockContext);
export function AppLock({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<
    'loading' | 'setup' | 'locked' | 'unlocked'
  >('loading');
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState('');
  const [generation, setGeneration] = useState(0);
  const epoch = useRef(0);
  const configured = useRef<boolean | null>(null);
  const active = useRef(
    AppState.currentState !== 'background' &&
      AppState.currentState !== 'inactive',
  );
  const mounted = useRef(true);
  const load = async () => {
    setError('');
    try {
      const exists = await hasPasscode();
      if (!mounted.current) {
        return;
      }
      configured.current = exists;
      setStatus(exists ? 'locked' : 'setup');
    } catch {
      if (mounted.current) {
        setError(
          'Unable to access secure storage. Please unlock your device and try again.',
        );
      }
    }
  };
  useEffect(() => {
    mounted.current = true;
    load();
    const subscription = AppState.addEventListener('change', next => {
      active.current = next === 'active';
      // Lock on departure as well as return, including the iOS inactive state.
      if (next !== 'active') {
        epoch.current += 1;
        setGeneration(epoch.current);
        if (configured.current !== null) {
          setStatus(configured.current ? 'locked' : 'setup');
        }
      }
    });
    return () => {
      mounted.current = false;
      subscription.remove();
    };
  }, []);
  const locked = status !== 'unlocked';
  useEffect(() => {
    if (!locked) {
      return;
    }
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => true,
    );
    return () => subscription.remove();
  }, [locked]);
  const submit = async (pin: string) => {
    const started = epoch.current;
    if (!active.current) {
      return;
    }
    if (configured.current) {
      await verifyPasscode(pin);
    } else {
      await createPasscode(pin);
      configured.current = true;
    }
    if (!mounted.current) {
      return;
    }
    if (started !== epoch.current || !active.current) {
      setStatus('locked');
      return;
    }
    setOpened(true);
    setStatus('unlocked');
  };
  return (
    <LockContext.Provider value={{ locked }}>
      <View style={s.root}>
        {opened ? (
          <View
            style={[s.root, locked && s.hidden]}
            pointerEvents={locked ? 'none' : 'auto'}
            accessibilityElementsHidden={locked}
            importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
          >
            {children}
          </View>
        ) : null}
        {locked ? (
          <View style={s.cover} accessibilityViewIsModal>
            {status === 'loading' ? (
              <View style={s.loading}>
                <Text style={s.title}>Whale</Text>
                <Text style={s.message}>{error || 'Securing your space…'}</Text>
                {error ? (
                  <Pressable accessibilityRole="button" onPress={load}>
                    <Text style={s.retry}>Try again</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <PasscodeScreen
                key={generation}
                mode={status === 'setup' ? 'setup' : 'unlock'}
                onSubmit={submit}
              />
            )}
          </View>
        ) : null}
      </View>
    </LockContext.Provider>
  );
}
const s = StyleSheet.create({
  root: { flex: 1 },
  hidden: { opacity: 0 },
  cover: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background,
    zIndex: 100,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 20,
  },
  title: { fontSize: 28, fontWeight: '700', color: colors.primary },
  message: { color: colors.textMuted, textAlign: 'center' },
  retry: { color: colors.link, fontWeight: '600', padding: 16 },
});
