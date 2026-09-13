import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { OnboardingButton } from '../components/OnboardingButton';
import { colors } from '../../../theme/tokens';

interface WelcomeScreenProps {
  onGetStarted: () => void;
  onLogin: () => void;
  onContinueWithEmail: () => void;
  onContinueWithApple: () => void;
}

export function WelcomeScreen({
  onGetStarted,
  onLogin,
  onContinueWithEmail,
  onContinueWithApple,
}: WelcomeScreenProps) {
  return (
    <View className="flex-1 bg-surface">
      <View className="absolute -right-28 -top-28 h-72 w-72 rounded-full bg-ambient opacity-40" />

      <ScrollView
        bounces={false}
        contentContainerClassName="flex-grow items-center"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content flex-1 px-5 pb-8 pt-6">
          <View className="flex-1 items-center justify-center py-6">
            <Text
              accessibilityRole="header"
              className="mb-6 text-center text-[32px] font-bold leading-10 tracking-[-0.8px] text-text-brand"
            >
              Whale
            </Text>

            <View className="mb-6 w-full overflow-hidden rounded-2xl border border-border-light/30 bg-surface shadow-sm">
              <Image
                accessibilityLabel="Tennis coach standing on an indoor court"
                className="w-full"
                resizeMode="cover"
                source={require('../../../assets/images/welcome-coach.png')}
                style={{ aspectRatio: 350 / 256 }}
              />
            </View>

            <Text className="mb-4 max-w-[310px] text-center text-2xl font-bold leading-8 tracking-[-0.24px] text-text-primary">
              Find the right coach for your game.
            </Text>
            <Text className="max-w-[310px] text-center text-base leading-6 text-text-muted">
              Explore sample coaches and plan your training. This preview saves
              data on this device. Live bookings and account sign-in are
              unavailable.
            </Text>
          </View>

          <View className="gap-4">
            <OnboardingButton label="Get started" onPress={onGetStarted} />
            <OnboardingButton
              label="Log in (unavailable)"
              disabled
              onPress={onLogin}
              variant="outline"
            />

            <View className="flex-row items-center gap-4 py-2 opacity-50">
              <View className="h-px flex-1 bg-border-light" />
              <Text className="text-xs leading-4 text-text-muted">
                or continue with
              </Text>
              <View className="h-px flex-1 bg-border-light" />
            </View>

            <View className="flex-row gap-3">
              <SocialButton
                accessibilityLabel="Continue with email"
                iconName="email-outline"
                onPress={onContinueWithEmail}
              />
              <SocialButton
                accessibilityLabel="Continue with Apple"
                iconName="apple"
                onPress={onContinueWithApple}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

interface SocialButtonProps {
  accessibilityLabel: string;
  iconName: string;
  onPress: () => void;
}

function SocialButton({
  accessibilityLabel,
  iconName,
  onPress,
}: SocialButtonProps) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      disabled
      accessibilityState={{ disabled: true }}
      className="h-12 flex-1 items-center justify-center rounded-lg border border-border-light bg-surface"
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <MaterialCommunityIcons
        color={colors.textPrimary}
        name={iconName}
        size={21}
      />
    </Pressable>
  );
}
