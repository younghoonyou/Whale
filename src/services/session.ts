import * as Keychain from 'react-native-keychain';

const options = {
  service: 'whale.session.v1',
  accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export async function getAuthToken(): Promise<string | null> {
  const credentials = await Keychain.getGenericPassword(options);
  if (!credentials) {
    return null;
  }
  return credentials.password || null;
}

export async function setAuthToken(token: string): Promise<void> {
  const result = await Keychain.setGenericPassword('whale-session', token, options);
  if (!result) {
    throw new Error('Unable to save your session. Please try again.');
  }
}

export async function clearAuthToken(): Promise<void> {
  await Keychain.resetGenericPassword(options);
}
