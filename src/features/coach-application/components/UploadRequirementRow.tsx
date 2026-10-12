import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../../theme/tokens';

interface UploadRequirementRowProps {
  title: string;
  detail: string;
  iconName: string;
  onPress: () => void;
  disabled?: boolean;
  statusLabel?: string;
}

export function UploadRequirementRow({
  title,
  detail,
  iconName,
  onPress,
  disabled = false,
  statusLabel,
}: UploadRequirementRowProps) {
  const status = disabled ? 'UNAVAILABLE' : statusLabel ?? 'REQUIRED';

  return (
    <Pressable
      accessibilityLabel={`${title}. ${detail}. ${status}`}
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ disabled }}
      className="min-h-[84px] w-full flex-row items-center justify-between rounded-xl bg-surface p-4"
      onPress={onPress}
      style={({ pressed }) => [styles.card, { opacity: pressed ? 0.78 : 1 }]}
    >
      <View className="mr-3 flex-1 flex-row items-center gap-4">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-accent">
          <MaterialCommunityIcons
            color={colors.link}
            name={iconName}
            size={23}
          />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-medium leading-5 text-text-primary">
            {title}
          </Text>
          <Text className="text-xs leading-4 text-text-muted">{detail}</Text>
        </View>
      </View>

      <View className="flex-row items-center gap-2">
        <View className="rounded-full bg-icon-surface px-2 py-1">
          <Text className="text-xs font-bold leading-4 text-text-muted">
            {status}
          </Text>
        </View>
        <MaterialCommunityIcons
          color={colors.textMuted}
          name="chevron-right"
          size={22}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
});
