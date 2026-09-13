import * as Keychain from 'react-native-keychain';

const options = {
  service: 'whale.app-lock.v1',
  accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};
type Record = { pin: string; failures: number; retryAt: number };
let queue: Promise<unknown> = Promise.resolve();
function exclusive<T>(operation: () => Promise<T>): Promise<T> {
  const result = queue.then(operation, operation);
  queue = result.catch(() => undefined);
  return result;
}
async function read(): Promise<Record | null> {
  const credentials = await Keychain.getGenericPassword(options);
  if (!credentials) {
    return null;
  }
  const record = JSON.parse(credentials.password) as Record;
  if (
    !/^\d{6}$/.test(record.pin) ||
    !Number.isInteger(record.failures) ||
    record.failures < 0 ||
    !Number.isFinite(record.retryAt)
  ) {
    throw new Error('Unable to read your app password.');
  }
  return record;
}
async function write(record: Record) {
  const result = await Keychain.setGenericPassword(
    'whale-app-lock',
    JSON.stringify(record),
    options,
  );
  if (!result) {
    throw new Error('Unable to save your password. Please try again.');
  }
}
async function check(pin: string): Promise<void> {
  const record = await read();
  if (!record) {
    throw new Error('Set up your app password first.');
  }
  if (record.retryAt > Date.now()) {
    throw new Error(
      `Please wait ${Math.ceil(
        (record.retryAt - Date.now()) / 1000,
      )} seconds before trying again.`,
    );
  }
  if (!/^\d{6}$/.test(pin) || record.pin !== pin) {
    const failures = record.failures + 1;
    const delay =
      failures >= 5 ? Math.min(300, 30 * 2 ** Math.min(failures - 5, 4)) : 0;
    await write({ ...record, failures, retryAt: Date.now() + delay * 1000 });
    throw new Error(
      delay
        ? `Too many attempts. Please wait ${delay} seconds.`
        : 'Incorrect password. Please try again.',
    );
  }
  await write({ ...record, failures: 0, retryAt: 0 });
}
export const hasPasscode = () => exclusive(async () => Boolean(await read()));
export const verifyPasscode = (pin: string) => exclusive(() => check(pin));
export const createPasscode = (pin: string) =>
  exclusive(async () => {
    if (!/^\d{6}$/.test(pin)) {
      throw new Error('Use exactly six digits.');
    }
    if (await read()) {
      throw new Error('An app password is already set.');
    }
    await write({ pin, failures: 0, retryAt: 0 });
  });
export const changePasscode = (current: string, next: string) =>
  exclusive(async () => {
    if (!/^\d{6}$/.test(next)) {
      throw new Error('Use exactly six digits.');
    }
    await check(current);
    if (current === next) {
      throw new Error('Choose a different password.');
    }
    await write({ pin: next, failures: 0, retryAt: 0 });
  });
