/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('@tanstack/react-query', () => {
  const actual = jest.requireActual('@tanstack/react-query');
  return {
    ...actual,
    QueryClientProvider: ({ children }) => children,
  };
});

jest.useFakeTimers();

test('moves through the onboarding screens and enables role selection', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;

  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });

  async function press(label: string) {
    await ReactTestRenderer.act(async () => {
      await renderer!.root
        .findAllByProps({ accessibilityLabel: label })[0]
        .props.onPress();
    });
  }
  for (const digit of '123456') {
    await press(`Digit ${digit}`);
  }
  await press('Continue');
  for (const digit of '123456') {
    await press(`Digit ${digit}`);
  }
  await press('Save password');

  expect(JSON.stringify(renderer!.toJSON())).toContain('Whale');

  await ReactTestRenderer.act(async () => {
    jest.advanceTimersByTime(1400);
    await Promise.resolve();
  });

  const welcomeButtons = renderer!.root.findAllByProps({
    accessibilityRole: 'button',
  });

  ReactTestRenderer.act(() => {
    welcomeButtons[0].props.onPress();
  });

  expect(JSON.stringify(renderer!.toJSON())).toContain(
    'Select your primary goal to help us personalize your experience.',
  );

  const roleOptions = renderer!.root.findAllByProps({
    accessibilityRole: 'radio',
  });

  ReactTestRenderer.act(() => {
    roleOptions[0].props.onPress();
  });

  const continueButton = renderer!.root.findByProps({
    accessibilityRole: 'button',
  });
  expect(continueButton.props.accessibilityState).toEqual({ disabled: false });

  ReactTestRenderer.act(() => {
    continueButton.props.onPress();
  });

  expect(JSON.stringify(renderer!.toJSON())).toContain('Personalize Your Path');
});
