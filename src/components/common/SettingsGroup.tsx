import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../theme/tokens';

export interface SettingItem {
  id: string;
  label: string;
  description?: string;
  icon: string;
  destructive?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

interface SettingsGroupProps {
  items: SettingItem[];
  compact?: boolean;
}

export function SettingsGroup({ items, compact = false }: SettingsGroupProps) {
  return (
    <View className="overflow-hidden rounded-xl bg-surface" style={styles.card}>
      {items.map((item, index) => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          disabled={item.disabled}
          accessibilityState={{ disabled: Boolean(item.disabled) }}
          className={[
            'min-h-14 flex-row items-center gap-3 px-4 py-3',
            index < items.length - 1 ? 'border-b border-divider' : '',
          ].join(' ')}
          onPress={item.onPress}
        >
          <View
            className={[
              'items-center justify-center rounded-full',
              compact ? 'h-6 w-6 bg-transparent' : 'h-10 w-10',
              item.destructive
                ? 'bg-warning-surface/30'
                : compact
                ? ''
                : 'bg-icon-surface',
            ].join(' ')}
          >
            <MaterialCommunityIcons
              color={item.destructive ? colors.alert : colors.primary}
              name={item.icon}
              size={compact ? 19 : 21}
            />
          </View>
          <View className="min-w-0 flex-1">
            <Text
              className={[
                'text-base leading-6',
                item.destructive
                  ? 'font-medium text-alert'
                  : 'text-text-primary',
              ].join(' ')}
            >
              {item.label}
            </Text>
            {item.description ? (
              <Text className="text-xs leading-4 text-text-muted">
                {item.description}
              </Text>
            ) : null}
          </View>
          {!item.destructive ? (
            <MaterialCommunityIcons
              color={colors.borderLight}
              name="chevron-right"
              size={20}
            />
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
});
