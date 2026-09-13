import React from 'react';
import { AccessibilityInfo, Animated, Text } from 'react-native';
import Renderer, { act } from 'react-test-renderer';
import { PageTransition } from '../src/components/navigation/PageTransition';

let renderer: Renderer.ReactTestRenderer;
afterEach(async () => {
  await act(async () => {
    renderer?.unmount();
  });
  jest.restoreAllMocks();
});

it('animates page changes with the native driver', async () => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(false);
  const timing = jest.spyOn(Animated, 'timing');
  await act(async () => {
    renderer = Renderer.create(
      <PageTransition routeKey="profile">
        <Text>Profile</Text>
      </PageTransition>,
    );
  });
  await act(async () => {
    renderer.update(
      <PageTransition routeKey="wallet">
        <Text>Wallet</Text>
      </PageTransition>,
    );
  });
  expect(timing).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ duration: 260, useNativeDriver: true }),
  );
});

it('does not animate when Reduce Motion is enabled', async () => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(true);
  const timing = jest.spyOn(Animated, 'timing');
  await act(async () => {
    renderer = Renderer.create(
      <PageTransition routeKey="profile">
        <Text>Profile</Text>
      </PageTransition>,
    );
  });
  await act(async () => {
    renderer.update(
      <PageTransition routeKey="wallet">
        <Text>Wallet</Text>
      </PageTransition>,
    );
  });
  expect(timing).not.toHaveBeenCalled();
});
