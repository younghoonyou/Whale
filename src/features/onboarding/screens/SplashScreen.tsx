import { StyleSheet, Text, View } from 'react-native';

import WhaleLogo from '../../../assets/images/whale-logo.svg';
import { colors } from '../../../theme/tokens';

export function SplashScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-surface px-5">
      <View className="absolute inset-x-0 bottom-0 h-1/2 bg-background opacity-30" />

      <View
        className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-background"
        style={styles.logoContainer}
      >
        <WhaleLogo
          width={40}
          height={44}
          color={colors.primary}
          accessibilityLabel="Whale logo"
        />
      </View>

      <Text
        accessibilityRole="header"
        className="mb-2 text-center text-[32px] font-bold leading-10 tracking-[-0.64px] text-text-brand"
      >
        Whale
      </Text>
      <Text className="max-w-[280px] text-center text-base leading-6 text-text-muted">
        Learn from people who know the game.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  logoContainer: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
});
