import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';

const whaleLogo =
  require('../../assets/images/whale-logo.png') as ImageSourcePropType;

const ORBIT_RADIUS = 44;
const LOGO_SIZE = 88;
const SWIM_DURATION_MS = 2200;

export function WhaleLoadingIndicator() {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: SWIM_DURATION_MS,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [progress]);

  const orbit = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const heading = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['90deg', '450deg'],
  });

  const stage = ORBIT_RADIUS * 2 + LOGO_SIZE;

  return (
    <View
      className="flex-1 items-center justify-center bg-surface"
      accessibilityLabel="Loading Whale"
      accessibilityRole="progressbar"
    >
      <View style={[styles.stage, { width: stage, height: stage }]}>
        <Animated.View
          style={[
            styles.orbitArm,
            {
              width: stage,
              height: stage,
              transform: [{ rotate: orbit }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.logoSlot,
              {
                transform: [{ translateY: -ORBIT_RADIUS }, { rotate: heading }],
              },
            ]}
          >
            <Image
              source={whaleLogo}
              style={styles.logo}
              resizeMode="contain"
              accessible={false}
            />
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitArm: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
});
