import { Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../theme/tokens';
import { AppButton } from './AppButton';

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View className="items-center px-6 py-10">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-soft">
        <MaterialCommunityIcons color={colors.primary} name={icon} size={29} />
      </View>
      <Text className="mt-5 text-center text-xl font-semibold leading-7 text-text-brand">
        {title}
      </Text>
      <Text className="mt-2 max-w-[290px] text-center text-sm leading-5 text-text-secondary">
        {description}
      </Text>
      {actionLabel && onAction ? (
        <View className="mt-6 min-w-[180px]">
          <AppButton label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
