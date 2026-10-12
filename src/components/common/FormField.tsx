import {
  Text,
  TextInput,
  StyleSheet,
  View,
} from 'react-native';
import type {
  KeyboardTypeOptions,
  TextInputProps,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../theme/tokens';

interface FormFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  iconName?: string;
  prefix?: string;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  secureTextEntry?: boolean;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  autoCorrect?: boolean;
  error?: string;
  editable?: boolean;
}

export function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  iconName,
  prefix,
  multiline = false,
  keyboardType,
  returnKeyType,
  onSubmitEditing,
  secureTextEntry = false,
  autoCapitalize,
  autoCorrect,
  error,
  editable = true,
}: FormFieldProps) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium leading-5 text-text-primary">
        {label}
      </Text>
      <View
        className={[
          'flex-row rounded-lg border bg-surface px-4',
          error ? 'border-alert' : 'border-border-light',
          multiline ? 'min-h-32 items-start py-4' : 'min-h-[52px] items-center',
        ].join(' ')}
      >
        {iconName ? (
          <MaterialCommunityIcons
            color={colors.placeholder}
            name={iconName}
            size={21}
            style={styles.icon}
          />
        ) : null}
        {prefix ? (
          <Text className="mr-2 text-base leading-6 text-text-muted">
            {prefix}
          </Text>
        ) : null}
        <TextInput
          accessibilityLabel={label}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          className={[
            'flex-1 p-0 text-base text-text-primary',
            multiline ? 'min-h-24 leading-6' : '',
          ].join(' ')}
          editable={editable}
          keyboardType={keyboardType}
          multiline={multiline}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          returnKeyType={returnKeyType}
          secureTextEntry={secureTextEntry}
          textAlignVertical={multiline ? 'top' : 'center'}
          value={value}
        />
      </View>
      {error ? (
        <Text className="text-sm leading-5 text-alert">{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  icon: {
    marginRight: 12,
  },
});
