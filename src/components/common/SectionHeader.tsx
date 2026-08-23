import { Pressable, Text, View } from 'react-native';

interface SectionHeaderProps {
  title: string;
  onViewAll?: () => void;
}

export function SectionHeader({ title, onViewAll }: SectionHeaderProps) {
  return (
    <View className="w-full flex-row items-end justify-between">
      <Text className="text-xl font-semibold leading-7 text-text-brand">
        {title}
      </Text>
      {onViewAll ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={onViewAll}
        >
          <Text className="text-sm font-medium leading-5 text-link">
            View all
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
