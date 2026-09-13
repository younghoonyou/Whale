import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { useLocalState } from '../../../state/LocalData';
import { TaskHeader } from '../../../components/navigation/TaskHeader';
import { colors } from '../../../theme/tokens';

interface NotificationsScreenProps {
  onBack: () => void;
}

type NotificationKey = 'messages' | 'bookings' | 'promotions' | 'updates';

export function NotificationsScreen({ onBack }: NotificationsScreenProps) {
  const [settings, setSettings] = useLocalState<
    Record<NotificationKey, boolean>
  >('notifications', {
    messages: true,
    bookings: true,
    promotions: false,
    updates: true,
  });

  const toggle = (key: NotificationKey) => {
    setSettings(current => ({ ...current, [key]: !current[key] }));
  };

  return (
    <View className="flex-1 bg-background">
      <TaskHeader onBack={onBack} title="Notifications" />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-6 px-5 py-6">
          <Text className="text-base leading-6 text-text-muted">
            Manage how you receive alerts and updates from Whale.
          </Text>
          <NotificationSection title="Account & Activity">
            <NotificationRow
              description="Direct messages from coaches or peers."
              enabled={settings.messages}
              icon="message-outline"
              label="New Messages"
              onToggle={() => toggle('messages')}
            />
            <NotificationRow
              description="Alerts for upcoming sessions."
              enabled={settings.bookings}
              icon="calendar-check-outline"
              label="Booking Reminders"
              onToggle={() => toggle('bookings')}
            />
          </NotificationSection>
          <NotificationSection title="Updates & Offers">
            <NotificationRow
              ambient
              description="Exclusive offers and seasonal discounts."
              enabled={settings.promotions}
              icon="bullhorn-outline"
              label="Promotions"
              onToggle={() => toggle('promotions')}
            />
            <NotificationRow
              description="App improvements and new features."
              enabled={settings.updates}
              icon="download-box-outline"
              label="System Updates"
              onToggle={() => toggle('updates')}
            />
          </NotificationSection>
        </View>
      </ScrollView>
    </View>
  );
}

function NotificationSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-2">
      <Text
        accessibilityRole="header"
        className="border-b border-divider pb-2 text-xl font-semibold leading-7 text-text-brand"
      >
        {title}
      </Text>
      <View
        className="overflow-hidden rounded-xl border border-divider/50 bg-surface px-4"
        style={styles.card}
      >
        {children}
      </View>
    </View>
  );
}

interface NotificationRowProps {
  label: string;
  description: string;
  icon: string;
  enabled: boolean;
  ambient?: boolean;
  onToggle: () => void;
}

function NotificationRow({
  label,
  description,
  icon,
  enabled,
  ambient = false,
  onToggle,
}: NotificationRowProps) {
  return (
    <View className="min-h-[84px] flex-row items-center gap-4 border-b border-divider/50 py-3 last:border-b-0">
      <View
        className={[
          'h-10 w-9 items-center justify-center rounded-lg',
          ambient ? 'bg-accent/50' : 'bg-primary/10',
        ].join(' ')}
      >
        <MaterialCommunityIcons color={colors.primary} name={icon} size={22} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-sm font-semibold leading-5 text-text-primary">
          {label}
        </Text>
        <Text className="text-xs leading-4 text-text-muted">{description}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        ios_backgroundColor={colors.divider}
        onValueChange={onToggle}
        thumbColor={colors.surface}
        trackColor={{ false: colors.divider, true: colors.primary }}
        value={enabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
});
