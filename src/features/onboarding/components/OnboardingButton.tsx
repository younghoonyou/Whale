import { Pressable, Text } from 'react-native';

interface OnboardingButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
  disabled?: boolean;
}

export function OnboardingButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
}: OnboardingButtonProps) {
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={[
        'min-h-[52px] w-full items-center justify-center rounded-xl border',
        isPrimary
          ? 'border-primary bg-primary'
          : 'border-border-light bg-surface',
        disabled ? 'border-primary-disabled bg-primary-disabled' : '',
      ].join(' ')}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed && !disabled ? 0.82 : 1 })}
    >
      <Text
        className={[
          'text-sm font-medium leading-5',
          isPrimary ? 'text-white' : 'text-text-brand',
        ].join(' ')}
      >
        {label}
      </Text>
    </Pressable>
  );
}
