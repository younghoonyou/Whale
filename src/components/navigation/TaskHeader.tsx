import { Pressable, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../theme/tokens';

interface TaskHeaderProps {
  title: string;
  onBack: () => void;
}

export function TaskHeader({ title, onBack }: TaskHeaderProps) {
  return (
    <View className="min-h-16 flex-row items-center border-b border-divider/50 bg-background px-3 py-2">
      <Pressable
        accessibilityLabel="Go back"
        accessibilityRole="button"
        className="h-11 w-11 items-center justify-center rounded-full"
        onPress={onBack}
      >
        <MaterialCommunityIcons
          color={colors.textBrand}
          name="arrow-left"
          size={22}
        />
      </Pressable>
      <Text
        accessibilityRole="header"
        className="flex-1 pr-11 text-center text-2xl font-bold leading-8 tracking-[-0.24px] text-text-brand"
      >
        {title}
      </Text>
    </View>
  );
}
