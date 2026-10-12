import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

interface SocialLoginButtonProps {
  label: string;
  onPress: () => void;
  icon: ReactNode;
  disabled?: boolean;
}

export function SocialLoginButton({
  label,
  onPress,
  icon,
  disabled = false,
}: SocialLoginButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={[
        'min-h-[52px] w-full flex-row items-center justify-center gap-3 rounded-xl border border-border-light bg-surface px-5',
        disabled ? 'opacity-40' : '',
      ].join(' ')}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed && !disabled ? 0.82 : 1 })}
    >
      <View className="h-5 w-5 items-center justify-center">{icon}</View>
      <Text className="text-sm font-semibold leading-5 text-text-primary">
        {label}
      </Text>
    </Pressable>
  );
}
