import { Pressable, Text, View } from 'react-native';

interface SegmentedControlProps<T extends string> {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'brand' | 'surface';
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  variant = 'brand',
}: SegmentedControlProps<T>) {
  return (
    <View className="w-full flex-row rounded-md bg-surface-secondary p-1">
      {options.map(option => {
        const isSelected = option === value;

        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            className={[
              'min-h-11 flex-1 items-center justify-center rounded-sm px-2',
              isSelected
                ? variant === 'brand'
                  ? 'bg-primary'
                  : 'border border-divider bg-surface'
                : 'bg-transparent',
            ].join(' ')}
            onPress={() => onChange(option)}
          >
            <Text
              adjustsFontSizeToFit
              className={[
                'text-center text-sm font-medium leading-5',
                isSelected
                  ? variant === 'brand'
                    ? 'text-white'
                    : 'text-text-brand'
                  : 'text-text-muted',
              ].join(' ')}
              numberOfLines={1}
            >
              {option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
