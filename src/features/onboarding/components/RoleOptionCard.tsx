import { Pressable, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../../theme/tokens';

export type OnboardingRole = 'learner' | 'coach';

interface RoleOptionCardProps {
  role: OnboardingRole;
  title: string;
  description: string;
  isSelected: boolean;
  onPress: (role: OnboardingRole) => void;
}

const iconByRole: Record<OnboardingRole, string> = {
  learner: 'dumbbell',
  coach: 'whistle-outline',
};

export function RoleOptionCard({
  role,
  title,
  description,
  isSelected,
  onPress,
}: RoleOptionCardProps) {
  return (
    <Pressable
      accessibilityLabel={`${title}. ${description}`}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      className={[
        'w-full flex-row gap-4 rounded-xl border bg-surface p-6',
        isSelected ? 'border-primary' : 'border-border-light',
      ].join(' ')}
      onPress={() => onPress(role)}
      style={({ pressed }) => ({ opacity: pressed ? 0.78 : 1 })}
    >
      <View
        className={[
          'h-12 w-12 shrink-0 items-center justify-center rounded-full',
          isSelected ? 'bg-primary' : 'bg-icon-surface',
        ].join(' ')}
      >
        <MaterialCommunityIcons
          color={isSelected ? colors.surface : colors.primary}
          name={iconByRole[role]}
          size={21}
        />
      </View>

      <View className="flex-1 gap-1">
        <Text className="text-xl font-semibold leading-7 text-text-primary">
          {title}
        </Text>
        <Text className="text-base leading-[22px] text-text-muted">
          {description}
        </Text>
      </View>
    </Pressable>
  );
}
