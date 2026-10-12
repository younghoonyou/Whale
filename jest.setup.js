/* global jest */

jest.mock(
  'react-native-vector-icons/MaterialCommunityIcons',
  () => 'MaterialCommunityIcons',
);

jest.mock('react-native-maps', () => {
  const { View } = require('react-native');

  return {
    __esModule: true,
    default: View,
    Marker: View,
  };
});

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();

  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async key => store.get(key) ?? null),
      setItem: jest.fn(async (key, value) => {
        store.set(key, value);
      }),
      removeItem: jest.fn(async key => {
        store.delete(key);
      }),
    },
  };
});

jest.mock('react-native-safe-area-context', () => {
  return {
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: ({ children }) => children,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('react-native-keychain', () => {
  const records = new Map();
  return {
    ACCESSIBLE: {
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WhenUnlockedThisDeviceOnly',
    },
    getGenericPassword: jest.fn(async (options = {}) => {
      if (options.service) {
        return records.get(options.service) ?? false;
      }
      return (
        records.get('whale.app-lock.v1') ??
        [...records.values()][0] ??
        false
      );
    }),
    setGenericPassword: jest.fn(async (username, password, options = {}) => {
      records.set(options.service ?? 'default', {
        username,
        password,
        service: options.service,
      });
      return { service: options.service, storage: 'test' };
    }),
    resetGenericPassword: jest.fn(async (options = {}) => {
      if (!options.service) {
        records.clear();
        return true;
      }
      records.delete(options.service);
      return true;
    }),
  };
});
