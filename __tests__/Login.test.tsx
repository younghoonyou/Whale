import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { LoginScreen } from '../src/features/auth/screens/LoginScreen';
import { MOCK_AUTH } from '../src/config/api';
import * as authApi from '../src/api/auth';

jest.mock('../src/api/auth', () => {
  const actual = jest.requireActual('../src/api/auth');
  return {
    ...actual,
    loginWithPassword: jest.fn(),
    loginWithSocial: jest.fn(),
  };
});

let renderer: Renderer.ReactTestRenderer;

async function press(label: string) {
  const button = renderer.root
    .findAll(
      item =>
        typeof item.props.onPress === 'function' &&
        (item.props.accessibilityLabel === label ||
          item.findAll(child => child.props.children === label).length > 0),
    )
    .at(-1);
  expect(button).toBeDefined();
  await act(async () => {
    button!.props.onPress();
  });
}

afterEach(async () => {
  await act(async () => {
    renderer?.unmount();
  });
  jest.clearAllMocks();
});

it('logs in with email and password', async () => {
  const onAuthenticated = jest.fn();
  jest.mocked(authApi.loginWithPassword).mockResolvedValue({
    token: 'session-token',
    expiresIn: 1800,
    user: {
      id: 'user-1',
      email: MOCK_AUTH.learnerEmail,
      firstName: 'Alex',
      lastName: 'Learner',
      role: 'learner',
      coachStatus: 'not_applied',
      isActive: true,
    },
  });

  await act(async () => {
    renderer = Renderer.create(
      <LoginScreen
        onAuthenticated={onAuthenticated}
        onBack={jest.fn()}
        onCreateAccount={jest.fn()}
      />,
    );
  });

  expect(JSON.stringify(renderer.toJSON())).toContain('Continue with Google');
  expect(JSON.stringify(renderer.toJSON())).toContain('Continue with Apple');
  await press('Log in');
  expect(authApi.loginWithPassword).toHaveBeenCalledWith(
    MOCK_AUTH.learnerEmail,
    MOCK_AUTH.learnerPassword,
  );
  expect(onAuthenticated).toHaveBeenCalledWith(
    expect.objectContaining({ role: 'learner' }),
  );
});

it('logs in with Google using the mock identity token', async () => {
  const onAuthenticated = jest.fn();
  jest.mocked(authApi.loginWithSocial).mockResolvedValue({
    token: 'session-token',
    expiresIn: 1800,
    user: {
      id: 'user-1',
      email: MOCK_AUTH.learnerEmail,
      firstName: 'Alex',
      lastName: 'Learner',
      role: 'learner',
      coachStatus: 'not_applied',
      isActive: true,
    },
  });

  await act(async () => {
    renderer = Renderer.create(
      <LoginScreen
        onAuthenticated={onAuthenticated}
        onBack={jest.fn()}
        onCreateAccount={jest.fn()}
      />,
    );
  });

  await press('Continue with Google');
  expect(authApi.loginWithSocial).toHaveBeenCalledWith(
    'google',
    MOCK_AUTH.googleToken,
  );
  expect(onAuthenticated).toHaveBeenCalled();
});

it('shows a field error when email is invalid', async () => {
  await act(async () => {
    renderer = Renderer.create(
      <LoginScreen
        onAuthenticated={jest.fn()}
        onBack={jest.fn()}
        onCreateAccount={jest.fn()}
      />,
    );
  });

  await act(async () => {
    renderer.root
      .findAllByType(require('react-native').TextInput)
      .find(item => item.props.accessibilityLabel === 'Email')!
      .props.onChangeText('not-an-email');
  });
  await press('Log in');
  expect(JSON.stringify(renderer.toJSON())).toContain(
    'Enter a valid email address.',
  );
  expect(authApi.loginWithPassword).not.toHaveBeenCalled();
});
