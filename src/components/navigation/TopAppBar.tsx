import { Pressable, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../theme/tokens';

interface TopAppBarProps {
  title: string;
  onSearch: () => void;
  onNotifications: () => void;
  hasNotification?: boolean;
}

export function TopAppBar({
  title,
  onSearch,
  onNotifications,
  hasNotification = false,
}: TopAppBarProps) {
  return (
    <View className="min-h-[64px] w-full flex-row items-center justify-between bg-background px-5">
      <Text
        accessibilityRole="header"
        className="text-[28px] font-bold leading-9 tracking-[-0.5px] text-text-brand"
      >
        {title}
      </Text>
      <View className="flex-row gap-1">
        <IconButton
          accessibilityLabel="Search"
          icon="magnify"
          onPress={onSearch}
        />
        <View>
          <IconButton
            accessibilityLabel="Notifications"
            icon="bell-outline"
            onPress={onNotifications}
          />
          {hasNotification ? (
            <View className="absolute right-2 top-2 h-2 w-2 rounded-full bg-alert" />
          ) : null}
        </View>
      </View>
    </View>
  );
}

interface IconButtonProps {
  accessibilityLabel: string;
  icon: string;
  onPress: () => void;
}

function IconButton({ accessibilityLabel, icon, onPress }: IconButtonProps) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className="h-11 w-11 items-center justify-center rounded-full"
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.primarySoft : 'transparent',
      })}
    >
      <MaterialCommunityIcons color={colors.textMuted} name={icon} size={22} />
    </Pressable>
  );
}
