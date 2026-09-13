import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet } from 'react-native';

export function PageTransition({
  routeKey,
  direction = 'forward',
  children,
}: {
  routeKey: string;
  direction?: 'forward' | 'back';
  children: ReactNode;
}) {
  const progress = useRef(new Animated.Value(1)).current;
  const previous = useRef(routeKey);
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (mounted) {
          setReduceMotion(value);
        }
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  useLayoutEffect(() => {
    if (previous.current === routeKey) {
      if (reduceMotion) {
        progress.stopAnimation();
        progress.setValue(1);
      }
      return;
    }
    previous.current = routeKey;
    progress.stopAnimation();
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [routeKey, progress, reduceMotion]);
  return (
    <Animated.View
      style={[
        s.fill,
        {
          opacity: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0.3, 1],
          }),
          transform: [
            {
              translateX: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [direction === 'back' ? -24 : 24, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
const s = StyleSheet.create({ fill: { flex: 1 } });
