import { useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { SectionHeader } from '../../../components/common/SectionHeader';
import { SelectableChip } from '../../../components/common/SelectableChip';
import { SearchField } from '../../../components/common/SearchField';
import { EmptyState } from '../../../components/common/EmptyState';
import {
  LearnerTabBar,
  type LearnerTab,
} from '../../../components/navigation/LearnerTabBar';
import { colors } from '../../../theme/tokens';
import { CoachCard } from '../../coaches/components/CoachCard';
import { GroupSessionCard } from '../components/GroupSessionCard';
import {
  featuredCoaches,
  topRatedCoaches,
  groupSessions,
} from '../../../state/catalog';
import { useLocalState } from '../../../state/LocalData';
import {
  defaultCoachFilters,
  normalizeCoachFilters,
  type CoachFilters,
} from '../filters';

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
  const [storedFilters] = useLocalState<
    Partial<CoachFilters> & { rate?: string; distance?: string }
  >('filters', defaultCoachFilters);
  const activeFilters = normalizeCoachFilters(storedFilters);
  const [selectedFilter, setSelectedFilter] = useState<ExploreFilter>(
    activeFilters.sport,
  );
  const [search, setSearch] = useState('');
  const [favoriteIds, setFavoriteIds] = useLocalState<string[]>(
    'favorites',
    [],
  );
  const toggleFavorite = (coachId: string) =>
    setFavoriteIds(current =>
      current.includes(coachId)
        ? current.filter(id => id !== coachId)
        : [...current, coachId],
    );
  const matchesCoach = (coach: (typeof featuredCoaches)[number]) =>
    (selectedFilter === 'All' || selectedFilter === coach.sport) &&
    `${coach.name} ${coach.title} ${coach.sport} ${coach.description}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()) &&
    coach.hourlyRate >= Number(activeFilters.minRate) &&
    coach.hourlyRate <= Number(activeFilters.maxRate) &&
    coach.distanceKm <= Number(activeFilters.maxDistance) &&
    (!activeFilters.courtIncludedOnly || coach.courtIncluded);
  const matchesSession = (session: (typeof groupSessions)[number]) =>
    activeFilters.groupEnabled &&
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
        <View className="w-full max-w-content gap-7 px-5">
          <View className="gap-1">
            <Text className="text-sm font-medium text-text-secondary">
              Welcome back
            </Text>
            <Text
              accessibilityRole="header"
              className="text-[28px] font-bold leading-9 tracking-[-0.5px] text-text-brand"
            >
              Good afternoon, {firstName}
            </Text>
            <Pressable
              accessibilityLabel={`Current location: ${location}`}
              accessibilityRole="button"
              className="mt-1 min-h-11 self-start flex-row items-center gap-1 rounded-full pr-3"
              onPress={onChangeLocation}
            >
              <MaterialCommunityIcons
                color={colors.primary}
                name="map-marker"
                size={18}
              />
              <Text className="text-sm font-semibold leading-5 text-text-secondary">
                {location}
              </Text>
              <MaterialCommunityIcons
                color={colors.textMuted}
                name="chevron-down"
                size={17}
              />
            </Pressable>
          </View>

          <SearchField
            onChangeText={setSearch}
            onFilter={onOpenFilters}
            placeholder="Search coaches, sports, or skills"
            value={search}
          />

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
              contentContainerClassName="py-1"
              data={featuredCoaches.filter(matchesCoach)}
              ListEmptyComponent={
                <EmptyState
                  description="Try another sport or adjust your search and filters."
                  icon="account-search-outline"
                  title="No coaches found"
                />
              }
              horizontal
              ItemSeparatorComponent={HorizontalGap}
              keyExtractor={coach => coach.id}
              removeClippedSubviews={false}
              renderItem={({ item }) => (
                <CoachCard
                  coach={item}
                  isFavorite={favoriteIds.includes(item.id)}
                  layout="featured"
                  onBook={onBookCoach}
                  onPress={onSelectCoach}
                  onToggleFavorite={toggleFavorite}
                />
              )}
              showsHorizontalScrollIndicator={false}
            />
          </View>

          <View className="gap-4 pb-8">
            <SectionHeader title="Top-rated coaches" />
            <View className="gap-4">
              {topRatedCoaches.filter(matchesCoach).map(coach => (
                <CoachCard
                  key={coach.id}
                  coach={coach}
                  isFavorite={favoriteIds.includes(coach.id)}
                  onPress={onSelectCoach}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
              {!topRatedCoaches.filter(matchesCoach).length ? (
                <Text className="text-sm text-text-secondary">
                  No top-rated coaches match these filters.
                </Text>
              ) : null}
            </View>
          </View>

          {activeFilters.groupEnabled ? (
            <View className="gap-4">
              <SectionHeader
                title="Group Sessions"
                onViewAll={onViewAllSessions}
              />
              <FlatList
                contentContainerClassName="py-1"
                data={groupSessions.filter(matchesSession)}
                ListEmptyComponent={<Text>No sessions match your search.</Text>}
                horizontal
                ItemSeparatorComponent={HorizontalGap}
                keyExtractor={session => session.id}
                removeClippedSubviews={false}
                renderItem={({ item }) => (
                  <GroupSessionCard session={item} onJoin={onJoinSession} />
                )}
                showsHorizontalScrollIndicator={false}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
      <LearnerTabBar activeTab="explore" onSelectTab={onSelectTab} />
    </View>
  );
}

function HorizontalGap() {
  return <View className="w-4" />;
}
