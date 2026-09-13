import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useLocalState } from '../../../state/LocalData';
import { coaches } from '../../../state/catalog';
import { SelectableChip } from '../../../components/common/SelectableChip';
import {
  LearnerTabBar,
  type LearnerTab,
} from '../../../components/navigation/LearnerTabBar';
import { TopAppBar } from '../../../components/navigation/TopAppBar';
import { FavoriteCoachCard } from '../components/FavoriteCoachCard';

type SportFilter = 'All' | 'Fitness' | 'Tennis' | 'Pickleball';

interface FavoritesScreenProps {
  onSelectTab: (tab: LearnerTab) => void;
  onOpenCoach: (id: string) => void;
  onSearch: () => void;
  onNotifications: () => void;
}

const filters: SportFilter[] = ['All', 'Fitness', 'Tennis', 'Pickleball'];

const initialCoaches = coaches.map(coach => ({
  ...coach,
  sport: 'Tennis',
  location: 'Burnaby, BC',
  badge: coach.badge === 'NEW' ? ('NEW' as const) : ('VERIFIED COACH' as const),
}));

export function FavoritesScreen({
  onSelectTab,
  onOpenCoach,
  onSearch,
  onNotifications,
}: FavoritesScreenProps) {
  const [selectedFilter, setSelectedFilter] = useState<SportFilter>('All');
  const [favoriteIds, setFavoriteIds] = useLocalState<string[]>(
    'favorites',
    [],
  );

  const visibleCoaches = initialCoaches.filter(
    coach =>
      favoriteIds.includes(coach.id) &&
      (selectedFilter === 'All' || coach.sport === selectedFilter),
  );

  return (
    <View className="flex-1 bg-background">
      <TopAppBar
        onNotifications={onNotifications}
        onSearch={onSearch}
        title="Favorites"
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-6"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-6 px-5 py-6">
          <ScrollView
            contentContainerClassName="gap-2"
            horizontal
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
            {!visibleCoaches.length ? (
              <Text>
                No favorites yet. Save coaches using the heart on their profile.
              </Text>
            ) : null}
            {visibleCoaches.map(coach => (
              <FavoriteCoachCard
                key={coach.id}
                {...coach}
                onPress={() => onOpenCoach(coach.id)}
                onRemoveFavorite={() =>
                  setFavoriteIds(current =>
                    current.filter(id => id !== coach.id),
                  )
                }
              />
            ))}
          </View>
        </View>
      </ScrollView>
      <LearnerTabBar activeTab="favorite" onSelectTab={onSelectTab} />
    </View>
  );
}
