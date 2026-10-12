import { Pressable, TextInput, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../theme/tokens';

interface SearchFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  onFilter?: () => void;
}

export function SearchField({
  value,
  onChangeText,
  placeholder,
  onFilter,
}: SearchFieldProps) {
  return (
    <View className="min-h-[54px] flex-row items-center rounded-md border border-border bg-surface px-4">
      <MaterialCommunityIcons
        color={colors.textSubtle}
        name="magnify"
        size={21}
      />
      <TextInput
        accessibilityLabel={placeholder}
        className="mx-3 min-w-0 flex-1 p-0 text-base text-text-primary"
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        returnKeyType="search"
        value={value}
      />
      {onFilter ? (
        <Pressable
          accessibilityLabel="Open filters"
          accessibilityRole="button"
          className="h-10 w-10 items-center justify-center rounded-sm bg-primary-soft"
          onPress={onFilter}
        >
          <MaterialCommunityIcons
            color={colors.primary}
            name="tune-variant"
            size={20}
          />
        </Pressable>
      ) : null}
    </View>
  );
}
