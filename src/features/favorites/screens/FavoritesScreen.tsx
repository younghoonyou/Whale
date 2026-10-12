import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useLocalState } from '../../../state/LocalData';
import { coaches } from '../../../state/catalog';
import { SelectableChip } from '../../../components/common/SelectableChip';
import { EmptyState } from '../../../components/common/EmptyState';
import {
  LearnerTabBar,
  type LearnerTab,
} from '../../../components/navigation/LearnerTabBar';
import { TopAppBar } from '../../../components/navigation/TopAppBar';
import { CoachCard } from '../../coaches/components/CoachCard';

type SportFilter = 'All' | 'Fitness' | 'Tennis' | 'Pickleball';

interface FavoritesScreenProps {
  onSelectTab: (tab: LearnerTab) => void;
  onOpenCoach: (id: string) => void;
  onSearch: () => void;
  onNotifications: () => void;
}

const filters: SportFilter[] = ['All', 'Fitness', 'Tennis', 'Pickleball'];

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

  const visibleCoaches = coaches.filter(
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
        <View className="w-full max-w-content gap-6 px-5 pb-8 pt-3">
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
              <EmptyState
                actionLabel="Explore coaches"
                description={
                  favoriteIds.length
                    ? 'No saved coaches match this sport filter.'
                    : 'Save coaches you like and they will appear here for quick access.'
                }
                icon="heart-outline"
                onAction={() => onSelectTab('explore')}
                title={
                  favoriteIds.length
                    ? 'No matching favorites'
                    : 'No favorites yet'
                }
              />
            ) : null}
            {visibleCoaches.map(coach => (
              <CoachCard
                key={coach.id}
                coach={coach}
                isFavorite
                onPress={onOpenCoach}
                onToggleFavorite={() =>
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
