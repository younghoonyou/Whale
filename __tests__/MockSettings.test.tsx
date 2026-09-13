import React from 'react';
import { Alert, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Renderer, { act } from 'react-test-renderer';
import { LocalDataProvider, LOCAL_DATA_KEY } from '../src/state/LocalData';
import { PaymentMethodsScreen } from '../src/features/profile/screens/PaymentMethodsScreen';
import { BlockedUsersScreen } from '../src/features/profile/screens/BlockedUsersScreen';
import { SupportScreen } from '../src/features/profile/screens/SupportScreen';

let renderer: Renderer.ReactTestRenderer;
async function render(element: React.ReactNode) {
  await act(async () => {
    renderer = Renderer.create(
      <LocalDataProvider>{element}</LocalDataProvider>,
    );
  });
}
async function press(label: string) {
  await act(async () => {
    await renderer.root
      .findAllByProps({ accessibilityLabel: label })[0]
      .props.onPress();
  });
}
const data = async () =>
  JSON.parse((await AsyncStorage.getItem(LOCAL_DATA_KEY)) ?? '{}');
beforeEach(async () => {
  await AsyncStorage.removeItem(LOCAL_DATA_KEY);
});
afterEach(async () => {
  await act(async () => {
    renderer.unmount();
  });
  jest.restoreAllMocks();
});

it('lets users select a default, remove, and restore mock cards', async () => {
  await render(<PaymentMethodsScreen onBack={() => {}} />);
  await press('Make 8891 default');
  expect((await data())['mock-wallet'].defaultId).toBe('demo-mastercard');
  const alert = jest.spyOn(Alert, 'alert');
  await press('Remove 8891');
  await act(async () => {
    alert.mock.calls[0][2]![1].onPress!();
  });
  expect((await data())['mock-wallet'].defaultId).toBe('demo-visa');
  await press('Add mock payment method');
  await press('Add Mastercard 8891');
  expect((await data())['mock-wallet'].cards).toHaveLength(2);
});

it('unblocks a sample user only after confirmation and persists the result', async () => {
  await render(<BlockedUsersScreen onBack={() => {}} />);
  const alert = jest.spyOn(Alert, 'alert');
  await press('Unblock Jordan Lee');
  expect(JSON.stringify(renderer.toJSON())).toContain('Jordan Lee');
  await act(async () => {
    alert.mock.calls[0][2]![1].onPress!();
  });
  expect((await data()).blocked).toEqual(['Alex Rivera']);
  expect(JSON.stringify(renderer.toJSON())).not.toContain('Jordan Lee');
});

it('expands mock legal documents and supports local help requests', async () => {
  await render(
    <SupportScreen page="Legal" onBack={() => {}} onBlocked={() => {}} />,
  );
  await press('Privacy policy');
  expect(JSON.stringify(renderer.toJSON())).toContain('Sample privacy summary');
  await act(async () => {
    renderer.unmount();
  });
  await render(
    <SupportScreen page="Get help" onBack={() => {}} onBlocked={() => {}} />,
  );
  await press('Contact support');
  await act(async () => {
    renderer.root
      .findAllByType(TextInput)
      .find(input => input.props.accessibilityLabel === 'Support message')!
      .props.onChangeText('How do I plan tennis?');
  });
  await press('Save mock support request');
  expect((await data())['mock-support-tickets'][0].message).toBe(
    'How do I plan tennis?',
  );
  expect(JSON.stringify(renderer.toJSON())).toContain('It has not been sent');
});
