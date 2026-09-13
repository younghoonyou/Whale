import { useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { SectionHeader } from '../../../components/common/SectionHeader';
import { SelectableChip } from '../../../components/common/SelectableChip';
import {
  LearnerTabBar,
  type LearnerTab,
} from '../../../components/navigation/LearnerTabBar';
import { colors } from '../../../theme/tokens';
import { CompactCoachCard } from '../components/CompactCoachCard';
import { FeaturedCoachCard } from '../components/FeaturedCoachCard';
import { GroupSessionCard } from '../components/GroupSessionCard';
import {
  featuredCoaches,
  topRatedCoaches,
  groupSessions,
} from '../../../state/catalog';
import { useLocalState } from '../../../state/LocalData';

const filters = ['All', 'Fitness', 'Tennis', 'Pickleball'] as const;
type ExploreFilter = (typeof filters)[number];

interface ExploreScreenProps {
  firstName: string;
  location: string;
  onBookCoach: (coachId: string) => void;
  onChangeLocation: () => void;
  onOpenFilters: () => void;
  onJoinSession: (sessionId: string) => void;
  onSelectCoach: (coachId: string) => void;
  onSelectTab: (tab: LearnerTab) => void;
  onViewAllCoaches: () => void;
  onViewAllSessions: () => void;
}

export function ExploreScreen({
  firstName,
  location,
  onBookCoach,
  onChangeLocation,
  onOpenFilters,
  onJoinSession,
  onSelectCoach,
  onSelectTab,
  onViewAllCoaches,
  onViewAllSessions,
}: ExploreScreenProps) {
  const [selectedFilter, setSelectedFilter] = useState<ExploreFilter>('Tennis');
  const [search, setSearch] = useState('');
  const [limits] = useLocalState('filters', { rate: '100', distance: '25' });
  const matchesCoach = (coach: (typeof featuredCoaches)[number]) =>
    (selectedFilter === 'All' || selectedFilter === 'Tennis') &&
    `${coach.name} ${coach.description} Tennis`
      .toLowerCase()
      .includes(search.trim().toLowerCase()) &&
    coach.hourlyRate <= Number(limits.rate) &&
    coach.distanceKm <= Number(limits.distance);
  const matchesSession = (session: (typeof groupSessions)[number]) =>
    (selectedFilter === 'All' ||
      session.title.toLowerCase().includes(selectedFilter.toLowerCase())) &&
    `${session.title} ${session.coachName}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-8 pt-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-6 px-5">
          <View className="gap-2">
            <Text
              accessibilityRole="header"
              className="text-2xl font-bold leading-8 tracking-[-0.24px] text-text-brand"
            >
              Good afternoon, {firstName}
            </Text>
            <Pressable
              accessibilityLabel={`Current location: ${location}`}
              accessibilityRole="button"
              className="min-h-6 self-start flex-row items-center gap-2"
              onPress={onChangeLocation}
            >
              <MaterialCommunityIcons
                color={colors.textMuted}
                name="map-marker-outline"
                size={17}
              />
              <Text className="text-sm font-medium leading-5 text-text-muted">
                {location}
              </Text>
              <MaterialCommunityIcons
                color={colors.textMuted}
                name="chevron-down"
                size={17}
              />
            </Pressable>
          </View>

          <View className="min-h-[52px] flex-row items-center rounded-xl border border-border-strong bg-surface px-4">
            <MaterialCommunityIcons
              color={colors.placeholder}
              name="magnify"
              size={20}
            />
            <TextInput
              accessibilityLabel="Search coaches, sports, or skills"
              className="mx-3 flex-1 p-0 text-base text-text-primary"
              onChangeText={setSearch}
              placeholder="Search coaches, sports, or skills"
              placeholderTextColor={colors.borderLight}
              returnKeyType="search"
              value={search}
            />
            <Pressable
              accessibilityLabel="Open filters"
              accessibilityRole="button"
              hitSlop={12}
              onPress={onOpenFilters}
            >
              <MaterialCommunityIcons
                color={colors.primary}
                name="tune-variant"
                size={20}
              />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            contentContainerClassName="gap-3"
            showsHorizontalScrollIndicator={false}
          >
            {filters.map(filter => (
              <SelectableChip
                key={filter}
                isSelected={selectedFilter === filter}
                label={filter}
                onPress={() => setSelectedFilter(filter)}
              />
            ))}
          </ScrollView>

          <View className="gap-4">
            <SectionHeader
              title="Coaches near you"
              onViewAll={onViewAllCoaches}
            />
            <FlatList
              data={featuredCoaches.filter(matchesCoach)}
              ListEmptyComponent={<Text>No coaches match your search.</Text>}
              horizontal
              ItemSeparatorComponent={HorizontalGap}
              keyExtractor={coach => coach.id}
              renderItem={({ item }) => (
                <FeaturedCoachCard
                  coach={item}
                  onBook={onBookCoach}
                  onPress={onSelectCoach}
                />
              )}
              showsHorizontalScrollIndicator={false}
            />
          </View>

          <View className="gap-4 pb-8">
            <SectionHeader title="Top-rated coaches" />
            <View className="gap-4">
              {topRatedCoaches.filter(matchesCoach).map(coach => (
                <Pressable
                  key={coach.id}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${coach.name}`}
                  onPress={() => onSelectCoach(coach.id)}
                >
                  <CompactCoachCard coach={coach} />
                </Pressable>
              ))}
            </View>
          </View>

          <View className="gap-4">
            <SectionHeader
              title="Group Sessions"
              onViewAll={onViewAllSessions}
            />
            <FlatList
              data={groupSessions.filter(matchesSession)}
              ListEmptyComponent={<Text>No sessions match your search.</Text>}
              horizontal
              ItemSeparatorComponent={HorizontalGap}
              keyExtractor={session => session.id}
              renderItem={({ item }) => (
                <GroupSessionCard session={item} onJoin={onJoinSession} />
              )}
              showsHorizontalScrollIndicator={false}
            />
          </View>
        </View>
      </ScrollView>
      <LearnerTabBar activeTab="explore" onSelectTab={onSelectTab} />
    </View>
  );
}

function HorizontalGap() {
  return <View className="w-4" />;
}
