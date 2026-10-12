import { Image, Pressable, ScrollView, Text, View } from 'react-native';

import { OnboardingButton } from '../components/OnboardingButton';

interface WelcomeScreenProps {
  onGetStarted: () => void;
  onLogin: () => void;
}

export function WelcomeScreen({ onGetStarted, onLogin }: WelcomeScreenProps) {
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
              Book verified local coaches for fitness, tennis, and pickleball.
              Log in to sync your training across devices.
            </Text>
          </View>

          <View className="gap-4">
            <OnboardingButton label="Get started" onPress={onGetStarted} />
            <OnboardingButton
              label="Log in"
              onPress={onLogin}
              variant="outline"
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
