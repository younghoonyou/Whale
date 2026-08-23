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

import { SelectableChip } from '../../../components/common/SelectableChip';
import {
  LearnerTabBar,
  type LearnerTab,
} from '../../../components/navigation/LearnerTabBar';
import { TopAppBar } from '../../../components/navigation/TopAppBar';
import { colors } from '../../../theme/tokens';

type InboxFilter = 'All Messages' | 'Unread' | 'Archived';

interface InboxScreenProps {
  onSelectTab: (tab: LearnerTab) => void;
  onOpenThread: () => void;
  onSearch: () => void;
  onNotifications: () => void;
}

const filters: InboxFilter[] = ['All Messages', 'Unread', 'Archived'];

const threads = [
  {
    id: 'daniel',
    name: 'Daniel Park',
    preview: 'Sure, Court 3 works for me.',
    time: '2m ago',
    unread: true,
    image: require('../../../assets/images/inbox-daniel.png'),
  },
  {
    id: 'support',
    name: 'Whale Support',
    preview: 'Your coach verification has been approved.',
    time: '1h ago',
    icon: 'face-agent',
  },
  {
    id: 'emma',
    name: 'Emma Roberts',
    preview: "Great session today! Don't forget your stretches.",
    time: 'Yesterday',
    image: require('../../../assets/images/inbox-emma.png'),
  },
  {
    id: 'receipt',
    name: 'Payment Receipt',
    preview: 'Receipt for booking with Coach Daniel.',
    time: 'Tue',
    icon: 'cash-multiple',
    ambient: true,
  },
];

export function InboxScreen({
  onSelectTab,
  onOpenThread,
  onSearch,
  onNotifications,
}: InboxScreenProps) {
  const [filter, setFilter] = useState<InboxFilter>('All Messages');
  const visibleThreads =
    filter === 'Unread'
      ? threads.filter(thread => thread.unread)
      : filter === 'Archived'
        ? []
        : threads;

  return (
    <View className="flex-1 bg-background">
      <TopAppBar
        onNotifications={onNotifications}
        onSearch={onSearch}
        title="Whale"
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-8"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-6 px-5 pb-8 pt-8">
          <Text
            accessibilityRole="header"
            className="text-[32px] font-bold leading-10 tracking-[-0.64px] text-text-primary"
          >
            Inbox
          </Text>
          <ScrollView
            contentContainerClassName="gap-2"
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            {filters.map(item => (
              <SelectableChip
                key={item}
                isSelected={filter === item}
                label={item}
                onPress={() => setFilter(item)}
              />
            ))}
          </ScrollView>
          <View className="gap-4">
            {visibleThreads.map(thread => (
              <MessageThread
                key={thread.id}
                {...thread}
                onPress={thread.id === 'daniel' ? onOpenThread : undefined}
              />
            ))}
          </View>
        </View>
      </ScrollView>
      <LearnerTabBar activeTab="inbox" onSelectTab={onSelectTab} />
    </View>
  );
}

interface MessageThreadProps {
  name: string;
  preview: string;
  time: string;
  unread?: boolean;
  image?: number;
  icon?: string;
  ambient?: boolean;
  onPress?: () => void;
}

function MessageThread({
  name,
  preview,
  time,
  unread = false,
  image,
  icon,
  ambient = false,
  onPress,
}: MessageThreadProps) {
  return (
    <Pressable
      accessibilityLabel={`${name}: ${preview}`}
      accessibilityRole="button"
      className={[
        'min-h-[88px] flex-row items-start gap-4 rounded-xl bg-surface p-4',
        unread ? '' : 'opacity-90',
      ].join(' ')}
      disabled={!onPress}
      onPress={onPress}
      style={styles.thread}
    >
      <View>
        {image ? (
          <Image
            accessibilityLabel={name}
            className="h-12 w-12 rounded-full border border-border-light"
            source={image}
          />
        ) : (
          <View
            className={[
              'h-12 w-12 items-center justify-center rounded-full',
              ambient ? 'bg-ambient' : 'bg-divider',
            ].join(' ')}
          >
            <MaterialCommunityIcons
              color={colors.primary}
              name={icon ?? 'email-outline'}
              size={22}
            />
          </View>
        )}
        {unread ? (
          <View className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-alert" />
        ) : null}
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row items-center justify-between gap-2">
          <Text
            className={[
              'min-w-0 flex-1 text-xl leading-7 text-text-primary',
              unread ? 'font-semibold' : 'font-medium',
            ].join(' ')}
            numberOfLines={1}
          >
            {name}
          </Text>
          <Text
            className={[
              'text-xs leading-4',
              unread ? 'font-bold text-text-brand' : 'text-text-subtle',
            ].join(' ')}
          >
            {time}
          </Text>
        </View>
        <Text
          className={[
            'text-base leading-6',
            unread
              ? 'font-semibold text-text-primary'
              : 'text-text-muted',
          ].join(' ')}
          numberOfLines={2}
        >
          {preview}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  thread: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
});
