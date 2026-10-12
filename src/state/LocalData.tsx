import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { Pressable, Text, View } from 'react-native';

import { WhaleLoadingIndicator } from '../components/common/WhaleLoadingIndicator';

export const LOCAL_DATA_KEY = 'whale.local.v1';
type Data = Record<string, unknown>;
const Context = createContext<{
  data: Data;
  update: (key: string, value: SetStateAction<any>, initial: unknown) => void;
  clear: () => Promise<void>;
} | null>(null);

export function LocalDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const current = useRef<Data>({});
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    AsyncStorage.getItem(LOCAL_DATA_KEY)
      .then(raw => {
        const parsed = raw ? JSON.parse(raw) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('Invalid data');
        }
        current.current = parsed;
        setData(parsed);
        setReady(true);
      })
      .catch(() =>
        setError('Unable to load saved data. Restart the app to retry.'),
      );
  }, []);
  const persist = (next: Data) => {
    queue.current = queue.current
      .then(() => AsyncStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(next)))
      .then(() => setError(''))
      .catch(() => setError('Changes could not be saved on this device.'));
  };
  const update = (
    key: string,
    value: SetStateAction<any>,
    initial: unknown,
  ) => {
    const previous = current.current[key] ?? initial;
    const next = {
      ...current.current,
      [key]: typeof value === 'function' ? value(previous) : value,
    };
    current.current = next;
    setData(next);
    persist(next);
  };
  const clear = async () => {
    await queue.current;
    await AsyncStorage.removeItem(LOCAL_DATA_KEY);
    current.current = {};
    setData({});
  };
  return (
    <Context.Provider value={{ data, update, clear }}>
      {error ? (
        <View className="bg-background p-4">
          <Text accessibilityRole="alert">{error}</Text>
          {ready ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => persist(current.current)}
            >
              <Text>Retry saving</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {ready ? children : <WhaleLoadingIndicator />}
    </Context.Provider>
  );
}

export function useLocalState<T>(
  key: string,
  initial: T,
): [T, (value: SetStateAction<T>) => void] {
  const context = useContext(Context);
  if (!context) {
    throw new Error('LocalDataProvider is required');
  }
  return [
    (context.data[key] as T) ?? initial,
    value => context.update(key, value, initial),
  ];
}

export function useLocalData() {
  const context = useContext(Context);
  if (!context) {
    throw new Error('LocalDataProvider is required');
  }
  return context.data;
}

export function useClearLocalData() {
  const context = useContext(Context);
  if (!context) {
    throw new Error('LocalDataProvider is required');
  }
  return context.clear;
}
