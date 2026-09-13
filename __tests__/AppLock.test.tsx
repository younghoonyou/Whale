import React from 'react';
import { AppState, Text, type AppStateStatus } from 'react-native';
import Renderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { AppLock } from '../src/features/security/AppLock';
import { PasscodeScreen } from '../src/features/security/PasscodeScreen';
import {
  createPasscode,
  verifyPasscode,
  changePasscode,
} from '../src/features/security/passcode';

let renderer: Renderer.ReactTestRenderer | undefined;
let appState: (state: AppStateStatus) => void;
async function press(label: string) {
  await act(async () => {
    await renderer!.root
      .findAllByProps({ accessibilityLabel: label })[0]
      .props.onPress();
  });
}
async function pin(value: string) {
  for (const digit of value) {
    await press(`Digit ${digit}`);
  }
}
async function mount() {
  await act(async () => {
    renderer = Renderer.create(
      <AppLock>
        <Text>Private training page</Text>
      </AppLock>,
    );
  });
}
beforeEach(async () => {
  await Keychain.resetGenericPassword();
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_event, listener) => {
      appState = listener;
      return { remove: jest.fn() };
    });
});
afterEach(async () => {
  if (renderer) {
    await act(async () => {
      renderer!.unmount();
    });
    renderer = undefined;
  }
  jest.restoreAllMocks();
});

it('requires six-digit setup and confirmation before exposing the app', async () => {
  await mount();
  expect(JSON.stringify(renderer!.toJSON())).not.toContain(
    'Private training page',
  );
  await pin('12345');
  expect(
    renderer!.root.findAllByProps({ accessibilityLabel: 'Continue' })[0].props
      .accessibilityState.disabled,
  ).toBe(true);
  await pin('6');
  await press('Continue');
  await pin('111111');
  await press('Save password');
  expect(JSON.stringify(renderer!.toJSON())).toContain(
    'Passwords do not match',
  );
  expect(await Keychain.getGenericPassword()).toBe(false);
  await pin('123456');
  await press('Continue');
  await pin('123456');
  await press('Save password');
  expect(JSON.stringify(renderer!.toJSON())).toContain('Private training page');
});

it('locks on every background and inactive transition and preserves the mounted page', async () => {
  await createPasscode('123456');
  await mount();
  await pin('123456');
  await press('Unlock Whale');
  for (const state of ['background', 'inactive'] as const) {
    await act(async () => {
      appState(state);
      appState('active');
    });
    expect(JSON.stringify(renderer!.toJSON())).toContain('Welcome back.');
    expect(
      renderer!.root.findAllByProps({
        importantForAccessibility: 'no-hide-descendants',
      }).length,
    ).toBeGreaterThan(0);
    await pin('654321');
    await press('Unlock Whale');
    expect(JSON.stringify(renderer!.toJSON())).toContain('Incorrect password');
    await pin('123456');
    await press('Unlock Whale');
    expect(JSON.stringify(renderer!.toJSON())).not.toContain('Welcome back.');
  }
});

it('requires unlocking after a cold start', async () => {
  await createPasscode('123456');
  await mount();
  expect(JSON.stringify(renderer!.toJSON())).toContain('Welcome back.');
  expect(JSON.stringify(renderer!.toJSON())).not.toContain(
    'Private training page',
  );
});

it('fails closed when secure storage cannot be read or written', async () => {
  jest
    .mocked(Keychain.getGenericPassword)
    .mockRejectedValueOnce(new Error('Unavailable'));
  await mount();
  expect(JSON.stringify(renderer!.toJSON())).toContain(
    'Unable to access secure storage',
  );
  expect(JSON.stringify(renderer!.toJSON())).not.toContain(
    'Private training page',
  );
  await act(async () => {
    renderer!.unmount();
  });
  await mount();
  await pin('123456');
  await press('Continue');
  await pin('123456');
  jest.mocked(Keychain.setGenericPassword).mockResolvedValueOnce(false);
  await press('Save password');
  expect(JSON.stringify(renderer!.toJSON())).toContain(
    'Unable to save your password',
  );
  expect(JSON.stringify(renderer!.toJSON())).not.toContain(
    'Private training page',
  );
});

it('persists failed attempts and throttles guessing', async () => {
  await createPasscode('123456');
  for (let attempt = 0; attempt < 5; attempt++) {
    await expect(verifyPasscode('000000')).rejects.toThrow();
  }
  await expect(verifyPasscode('123456')).rejects.toThrow('Please wait');
  const credential = await Keychain.getGenericPassword();
  expect(credential && JSON.parse(credential.password).failures).toBe(5);
});

it('requires the current password before changing it', async () => {
  await createPasscode('123456');
  await expect(changePasscode('000000', '654321')).rejects.toThrow(
    'Incorrect password',
  );
  const complete = jest.fn(async () => {});
  await act(async () => {
    renderer = Renderer.create(
      <PasscodeScreen mode="change" onSubmit={complete} onBack={() => {}} />,
    );
  });
  await pin('123456');
  await press('Continue');
  await pin('654321');
  await press('Continue');
  await pin('654321');
  await press('Save password');
  expect(complete).toHaveBeenCalled();
  await expect(verifyPasscode('123456')).rejects.toThrow('Incorrect password');
  await expect(verifyPasscode('654321')).resolves.toBeUndefined();
});

it('does not unlock if verification finishes after the app backgrounds', async () => {
  await createPasscode('123456');
  await mount();
  await pin('123456');
  const credential = await Keychain.getGenericPassword();
  let finish!: (value: typeof credential) => void;
  jest.mocked(Keychain.getGenericPassword).mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finish = resolve;
      }),
  );
  let verification: Promise<void>;
  await act(async () => {
    verification = renderer!.root
      .findAllByProps({ accessibilityLabel: 'Unlock Whale' })[0]
      .props.onPress();
  });
  await act(async () => {
    appState('background');
    appState('active');
    finish(credential);
    await verification;
  });
  expect(JSON.stringify(renderer!.toJSON())).toContain('Welcome back.');
  expect(JSON.stringify(renderer!.toJSON())).not.toContain(
    'Private training page',
  );
});
