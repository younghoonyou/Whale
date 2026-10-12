import { Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../theme/tokens';

interface VerificationBadgeProps {
  compact?: boolean;
}

export function VerificationBadge({ compact = false }: VerificationBadgeProps) {
  return (
    <View
      className={[
        'flex-row items-center rounded-full bg-primary-soft',
        compact ? 'gap-1 px-2 py-1' : 'gap-1.5 px-3 py-1.5',
      ].join(' ')}
    >
      <MaterialCommunityIcons
        color={colors.primary}
        name="check-decagram"
        size={compact ? 13 : 15}
      />
      <Text
        className={[
          'font-semibold text-text-brand',
          compact ? 'text-[10px] leading-[14px]' : 'text-xs leading-4',
        ].join(' ')}
      >
        Verified
      </Text>
    </View>
  );
}
