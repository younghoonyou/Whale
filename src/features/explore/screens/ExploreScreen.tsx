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
import type { CoachSummary, GroupSessionSummary } from '../types';

const filters = ['All', 'Fitness', 'Tennis', 'Pickleball'] as const;
type ExploreFilter = (typeof filters)[number];

const featuredCoaches: CoachSummary[] = [
  {
    id: 'marcus-vance',
    name: 'Marcus Vance',
    description: 'Professional Tennis Coach • 8 yrs exp',
    rating: 4.9,
    distanceKm: 2.4,
    hourlyRate: 65,
    image: require('../../../assets/images/marcus-vance.png'),
    badge: 'VERIFIED',
  },
  {
    id: 'elena-rostova',
    name: 'Elena Rostova',
    description: 'NCAA D1 Player • 3 yrs exp',
    rating: 5,
    distanceKm: 4.1,
    hourlyRate: 45,
    image: require('../../../assets/images/elena-rostova.png'),
    badge: 'NEW',
  },
];

const topRatedCoaches: CoachSummary[] = [
  {
    id: 'david-chen',
    name: 'David Chen',
    description: 'ATP Certified • 12 yrs exp',
    rating: 4.9,
    distanceKm: 5.5,
    hourlyRate: 80,
    image: require('../../../assets/images/david-chen.png'),
    badge: 'VERIFIED',
  },
  {
    id: 'sarah-jenkins',
    name: 'Sarah Jenkins',
    description: 'Former Pro • 5 yrs exp',
    rating: 4.8,
    distanceKm: 8.2,
    hourlyRate: 55,
    image: require('../../../assets/images/sarah-jenkins.png'),
  },
];

const groupSessions: GroupSessionSummary[] = [
  {
    id: 'intermediate-tennis-drills',
    title: 'Intermediate Tennis Drills',
    coachName: 'Marcus Vance',
    schedule: 'Sat, 10:00 AM',
    pricePerPerson: 45,
    seatsLeft: 3,
    image: require('../../../assets/images/elena-rostova.png'),
  },
  {
    id: 'pickleball-beginners',
    title: 'Pickleball for Beginners',
    coachName: 'Sarah Jenkins',
    schedule: 'Sun, 2:00 PM',
    pricePerPerson: 35,
    seatsLeft: 8,
    image: require('../../../assets/images/marcus-vance.png'),
  },
];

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
              data={featuredCoaches}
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
              {topRatedCoaches.map(coach => (
                <CompactCoachCard key={coach.id} coach={coach} />
              ))}
            </View>
          </View>

          <View className="gap-4">
            <SectionHeader
              title="Group Sessions"
              onViewAll={onViewAllSessions}
            />
            <FlatList
              data={groupSessions}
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
