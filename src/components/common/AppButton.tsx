import { Pressable, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../theme/tokens';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  icon?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
}

export function AppButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
}: AppButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={[
        'min-h-[52px] flex-row items-center justify-center gap-2 rounded-md px-5',
        variant === 'primary'
          ? 'bg-primary'
          : variant === 'secondary'
          ? 'border border-border bg-surface'
          : 'bg-transparent',
        disabled ? 'opacity-40' : '',
      ].join(' ')}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed && !disabled ? 0.82 : 1 })}
    >
      {icon ? (
        <MaterialCommunityIcons
          color={variant === 'primary' ? colors.surface : colors.primary}
          name={icon}
          size={19}
        />
      ) : null}
      <Text
        className={[
          'text-sm font-semibold leading-5',
          variant === 'primary' ? 'text-white' : 'text-text-brand',
        ].join(' ')}
      >
        {label}
      </Text>
    </Pressable>
  );
}
