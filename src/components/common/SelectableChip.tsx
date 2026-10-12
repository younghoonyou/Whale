import { Pressable, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../theme/tokens';

interface SelectableChipProps {
  label: string;
  isSelected: boolean;
  onPress: () => void;
  iconName?: string;
  className?: string;
}

export function SelectableChip({
  label,
  isSelected,
  onPress,
  iconName,
  className,
}: SelectableChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      className={[
        'min-h-11 flex-row items-center justify-center gap-2 rounded-full border px-4',
        isSelected ? 'border-primary bg-primary' : 'border-border bg-surface',
        className,
      ].join(' ')}
      onPress={onPress}
      style={({ pressed }) => ({
        opacity: pressed ? 0.78 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      {iconName ? (
        <MaterialCommunityIcons
          color={isSelected ? colors.surface : colors.textMuted}
          name={iconName}
          size={17}
        />
      ) : null}
      <Text
        className={[
          'text-sm font-medium leading-5',
          isSelected ? 'text-white' : 'text-text-primary',
        ].join(' ')}
      >
        {label}
      </Text>
    </Pressable>
  );
}
