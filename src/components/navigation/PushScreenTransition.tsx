import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const TRANSITION_DURATION_MS = 280;

interface PushScreenTransitionProps {
  children: ReactNode;
  visible: boolean;
}

export function PushScreenTransition({
  children,
  visible,
}: PushScreenTransitionProps) {
  const { width } = useWindowDimensions();
  const translateX = useSharedValue(width);
  const [isMounted, setIsMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setIsMounted(true);
      translateX.value = width;
      translateX.value = withTiming(0, {
        duration: TRANSITION_DURATION_MS,
        easing: Easing.out(Easing.cubic),
      });
      return;
    }

    if (!isMounted) {
      return;
    }

    translateX.value = withTiming(
      width,
      {
        duration: TRANSITION_DURATION_MS,
        easing: Easing.in(Easing.cubic),
      },
      finished => {
        if (finished) {
          runOnJS(setIsMounted)(false);
        }
      },
    );
  }, [isMounted, translateX, visible, width]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  if (!isMounted) {
    return null;
  }

  return (
    <Animated.View
      className="flex-1 bg-background"
      style={[styles.overlay, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
  },
});
