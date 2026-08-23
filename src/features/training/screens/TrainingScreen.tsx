import { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { SegmentedControl } from '../../../components/common/SegmentedControl';
import {
  LearnerTabBar,
  type LearnerTab,
} from '../../../components/navigation/LearnerTabBar';
import { TopAppBar } from '../../../components/navigation/TopAppBar';
import { colors } from '../../../theme/tokens';

type TrainingSection = 'Upcoming' | 'History';

interface TrainingScreenProps {
  onSelectTab: (tab: LearnerTab) => void;
  onSearch: () => void;
  onNotifications: () => void;
  onReschedule: () => void;
  onMessage: () => void;
  onScheduleNext: () => void;
}

export function TrainingScreen({
  onSelectTab,
  onSearch,
  onNotifications,
  onReschedule,
  onMessage,
  onScheduleNext,
}: TrainingScreenProps) {
  const [section, setSection] = useState<TrainingSection>('Upcoming');

  return (
    <View className="flex-1 bg-background">
      <TopAppBar
        hasNotification
        onNotifications={onNotifications}
        onSearch={onSearch}
        title="Training"
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-6"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-6 px-5 py-6">
          <SegmentedControl
            onChange={setSection}
            options={['Upcoming', 'History'] as const}
            value={section}
          />

          {section === 'Upcoming' ? (
            <UpcomingContent
              onMessage={onMessage}
              onReschedule={onReschedule}
              onScheduleNext={onScheduleNext}
            />
          ) : (
            <View className="items-center rounded-xl border border-dashed border-border-light p-8">
              <MaterialCommunityIcons
                color={colors.textSubtle}
                name="history"
                size={28}
              />
              <Text className="mt-2 text-sm font-medium text-text-muted">
                No past sessions yet
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
      <LearnerTabBar activeTab="training" onSelectTab={onSelectTab} />
    </View>
  );
}

interface UpcomingContentProps {
  onReschedule: () => void;
  onMessage: () => void;
  onScheduleNext: () => void;
}

function UpcomingContent({
  onReschedule,
  onMessage,
  onScheduleNext,
}: UpcomingContentProps) {
  return (
    <View className="gap-4">
      <SectionTitle>Scheduled Sessions</SectionTitle>
      <View className="gap-4 rounded-xl border border-divider bg-surface p-4" style={styles.card}>
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1 flex-row items-center gap-4">
            <Image
              accessibilityLabel="Coach Daniel"
              className="h-12 w-12 rounded-full bg-icon-surface"
              source={require('../../../assets/images/daniel-park.png')}
            />
            <View className="min-w-0 flex-1 gap-1">
              <Text className="text-sm font-bold leading-5 text-text-brand">
                Tennis with Daniel
              </Text>
              <View className="flex-row items-center gap-1">
                <MaterialCommunityIcons
                  color={colors.textMuted}
                  name="calendar-month-outline"
                  size={14}
                />
                <Text className="text-xs leading-4 text-text-muted">
                  Aug 15 at 5:00 PM
                </Text>
              </View>
            </View>
          </View>
          <View className="rounded bg-ambient px-2 py-1">
            <Text className="text-[10px] font-bold leading-[15px] tracking-[0.5px] text-status-text">
              CONFIRMED
            </Text>
          </View>
        </View>

        <View className="flex-row gap-2 rounded-lg bg-subtle p-3">
          <MaterialCommunityIcons
            color={colors.textSubtle}
            name="map-marker-outline"
            size={20}
          />
          <View className="min-w-0 flex-1">
            <Text className="text-[13px] leading-[19px] text-text-primary">
              Central Park Tennis Courts
            </Text>
            <Text className="text-xs leading-4 text-text-muted">
              Court 4, Enter via West 86th St.
            </Text>
          </View>
        </View>

        <View className="flex-row gap-2 pt-2">
          <ActionButton label="Reschedule" onPress={onReschedule} />
          <ActionButton label="Message" onPress={onMessage} primary />
        </View>
      </View>

      <View className="pt-4">
        <SectionTitle>My Packages</SectionTitle>
      </View>
      <View className="gap-3 rounded-xl border border-divider bg-surface p-5" style={styles.card}>
        <View className="flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1 gap-1">
            <Text className="text-base font-bold leading-6 text-text-brand">
              5-Session Tennis Package
            </Text>
            <Text className="text-xs leading-4 text-text-muted">
              with Coach Daniel
            </Text>
          </View>
          <Text className="text-xl text-text-brand">
            3<Text className="text-xs text-text-subtle"> / 5</Text>
          </Text>
        </View>
        <View
          accessibilityLabel="Three of five sessions completed"
          accessibilityRole="progressbar"
          className="h-2 overflow-hidden rounded-full bg-icon-surface"
        >
          <View className="h-full w-3/5 rounded-full bg-primary" />
        </View>
        <Text className="text-right text-xs leading-4 text-text-muted">
          2 sessions remaining
        </Text>
        <Pressable
          accessibilityRole="button"
          className="mt-2 min-h-12 flex-row items-center justify-center gap-2 rounded-lg bg-primary px-4"
          onPress={onScheduleNext}
        >
          <MaterialCommunityIcons
            color={colors.surface}
            name="plus"
            size={18}
          />
          <Text className="text-sm font-semibold leading-5 text-white">
            Schedule next session
          </Text>
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        className="mt-4 items-center rounded-xl border border-dashed border-border-light p-4 opacity-70"
      >
        <MaterialCommunityIcons
          color={colors.textSubtle}
          name="history"
          size={26}
        />
        <Text className="mt-2 text-sm font-medium leading-5 text-text-muted">
          Looking for past sessions?
        </Text>
        <Text className="mt-1 text-sm font-medium leading-5 text-link">
          View History
        </Text>
      </Pressable>
    </View>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <Text
      accessibilityRole="header"
      className="text-xl font-semibold leading-7 text-text-brand"
    >
      {children}
    </Text>
  );
}

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  primary?: boolean;
}

function ActionButton({
  label,
  onPress,
  primary = false,
}: ActionButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      className={[
        'min-h-11 flex-1 items-center justify-center rounded-lg',
        primary ? 'bg-primary' : 'bg-icon-surface',
      ].join(' ')}
      onPress={onPress}
    >
      <Text
        className={[
          'text-sm font-medium leading-5',
          primary ? 'text-white' : 'text-text-primary',
        ].join(' ')}
      >
        {label}
      </Text>
    </Pressable>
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
