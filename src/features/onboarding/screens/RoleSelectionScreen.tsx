import { ScrollView, Text, View } from 'react-native';

import {
  RoleOptionCard,
  type OnboardingRole,
} from '../components/RoleOptionCard';
import { OnboardingButton } from '../components/OnboardingButton';

interface RoleSelectionScreenProps {
  selectedRole: OnboardingRole | null;
  onSelectRole: (role: OnboardingRole) => void;
  onContinue: () => void;
}

export function RoleSelectionScreen({
  selectedRole,
  onSelectRole,
  onContinue,
}: RoleSelectionScreenProps) {
  return (
    <View className="flex-1 items-center bg-background">
      <View className="w-full max-w-content flex-1 px-5 pb-6 pt-6">
        <ScrollView
          bounces={false}
          contentContainerClassName="pb-6"
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-10 gap-2">
            <Text
              accessibilityRole="header"
              className="text-[32px] font-bold leading-10 tracking-[-0.64px] text-text-primary"
            >
              How do you want to{'\n'}use Whale?
            </Text>
            <Text className="text-base leading-6 text-text-muted">
              Select your primary goal to help us personalize your experience.
            </Text>
          </View>

          <View className="gap-4">
            <RoleOptionCard
              description="Find coaches and book training sessions."
              isSelected={selectedRole === 'learner'}
              onPress={onSelectRole}
              role="learner"
              title="I want to learn"
            />
            <RoleOptionCard
              description="Offer sessions and help others improve."
              isSelected={selectedRole === 'coach'}
              onPress={onSelectRole}
              role="coach"
              title="I want to coach"
            />
          </View>
        </ScrollView>

        <View className="gap-4 pt-4">
          <Text className="text-center text-xs leading-4 text-text-muted">
            You can become both a learner and a coach later.
          </Text>
          <OnboardingButton
            disabled={selectedRole === null}
            label="Continue"
            onPress={onContinue}
          />
        </View>
      </View>
    </View>
  );
}
