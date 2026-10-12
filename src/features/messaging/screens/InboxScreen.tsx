import { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { useLocalData, useLocalState } from '../../../state/LocalData';
import { coaches } from '../../../state/catalog';
import { SelectableChip } from '../../../components/common/SelectableChip';
import { EmptyState } from '../../../components/common/EmptyState';
import {
  LearnerTabBar,
  type LearnerTab,
} from '../../../components/navigation/LearnerTabBar';
import { TopAppBar } from '../../../components/navigation/TopAppBar';

type InboxFilter = 'All Messages' | 'Unread' | 'Archived';

interface InboxScreenProps {
  onSelectTab: (tab: LearnerTab) => void;
  onOpenThread: (name: string) => void;
  onSearch: () => void;
  onNotifications: () => void;
}

const filters: ReadonlyArray<{ label: string; value: InboxFilter }> = [
  { label: 'All', value: 'All Messages' },
  { label: 'Unread', value: 'Unread' },
  { label: 'Archived', value: 'Archived' },
];

type StoredMessage = {
  id: string;
  text: string;
  time: string;
};

export function InboxScreen({
  onSelectTab,
  onOpenThread,
  onSearch,
  onNotifications,
}: InboxScreenProps) {
  const [filter, setFilter] = useState<InboxFilter>('All Messages');
  const [archived] = useLocalState<string[]>('archived', []);
  const [unread] = useLocalState<string[]>('unread-conversations', []);
  const data = useLocalData();
  const threads = coaches
    .map(coach => {
      const messages = (data[`messages:${coach.name}`] ??
        []) as StoredMessage[];
      const latest = messages[messages.length - 1];
      return latest
        ? {
            id: coach.id,
            name: coach.name,
            preview: latest.text,
            time: formatThreadTime(latest.time),
            timestamp: latest.time,
            unread: unread.includes(coach.name),
            image: coach.image,
          }
        : null;
    })
    .filter(thread => thread !== null)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const visibleThreads = threads.filter(thread => {
    if (filter === 'Unread') {
      return thread.unread && !archived.includes(thread.name);
    }
    return archived.includes(thread.name) === (filter === 'Archived');
  });

  return (
    <View className="flex-1 bg-background">
      <TopAppBar
        onNotifications={onNotifications}
        onSearch={onSearch}
        title="Inbox"
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-8"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-5 px-5 pb-8 pt-3">
          <ScrollView
            contentContainerClassName="gap-2"
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            {filters.map(item => (
              <SelectableChip
                key={item.value}
                isSelected={filter === item.value}
                label={item.label}
                onPress={() => setFilter(item.value)}
              />
            ))}
          </ScrollView>
          <View>
            {!visibleThreads.length ? (
              <EmptyState
                actionLabel={
                  filter === 'All Messages' ? 'Find a coach' : undefined
                }
                description={
                  filter === 'Archived'
                    ? 'Conversations you archive will be kept here.'
                    : filter === 'Unread'
                    ? 'You are all caught up. New messages will appear here.'
                    : 'Start a conversation from a coach profile to coordinate your training.'
                }
                icon={
                  filter === 'Archived'
                    ? 'archive-outline'
                    : filter === 'Unread'
                    ? 'check-all'
                    : 'message-text-outline'
                }
                onAction={
                  filter === 'All Messages'
                    ? () => onSelectTab('explore')
                    : undefined
                }
                title={
                  filter === 'Archived'
                    ? 'No archived messages'
                    : filter === 'Unread'
                    ? 'No unread messages'
                    : 'Your inbox is empty'
                }
              />
            ) : null}
            {visibleThreads.map((thread, index) => (
              <View
                key={thread.id}
                className={
                  index < visibleThreads.length - 1
                    ? 'border-b border-divider'
                    : ''
                }
              >
                <MessageThread
                  {...thread}
                  onPress={() => onOpenThread(thread.name)}
                />
              </View>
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
  image: ImageSourcePropType;
  onPress?: () => void;
}

function MessageThread({
  name,
  preview,
  time,
  unread = false,
  image,
  onPress,
}: MessageThreadProps) {
  return (
    <Pressable
      accessibilityLabel={`${name}: ${preview}`}
      accessibilityRole="button"
      className={[
        'min-h-[84px] flex-row items-center gap-3 px-2 py-4',
        unread ? 'bg-primary-soft/50' : 'bg-transparent',
      ].join(' ')}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}
    >
      <View>
        <Image
          accessibilityLabel={name}
          className="h-14 w-14 rounded-full border border-border"
          source={image}
        />
        {unread ? (
          <View className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-primary" />
        ) : null}
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row items-center justify-between gap-2">
          <Text
            className={[
              'min-w-0 flex-1 text-base leading-6 text-text-primary',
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
            'text-sm leading-5',
            unread ? 'font-semibold text-text-primary' : 'text-text-muted',
          ].join(' ')}
          numberOfLines={2}
        >
          {preview}
        </Text>
      </View>
    </Pressable>
  );
}

function formatThreadTime(iso: string) {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) {
    return '';
  }
  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}
