import { useState } from 'react';
import { ScrollView, View } from 'react-native';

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
  onOpenCoach: () => void;
  onSearch: () => void;
  onNotifications: () => void;
}

const filters: SportFilter[] = ['All', 'Fitness', 'Tennis', 'Pickleball'];

const initialCoaches = [
  {
    id: 'marcus',
    name: 'Marcus Vance',
    description: 'Elite Strength & Conditioning',
    rating: 4.9,
    sport: 'Fitness',
    location: 'Downtown Gym',
    image: require('../../../assets/images/favorite-marcus.png'),
    badge: 'VERIFIED COACH' as const,
  },
  {
    id: 'elena',
    name: 'Elena Rossi',
    description: 'Professional Tennis Instructor',
    rating: 5,
    sport: 'Tennis',
    location: 'Westside Club',
    image: require('../../../assets/images/favorite-elena.png'),
    badge: 'NEW' as const,
  },
];

export function FavoritesScreen({
  onSelectTab,
  onOpenCoach,
  onSearch,
  onNotifications,
}: FavoritesScreenProps) {
  const [selectedFilter, setSelectedFilter] = useState<SportFilter>('All');
  const [favoriteIds, setFavoriteIds] = useState(() =>
    initialCoaches.map(coach => coach.id),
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
            {visibleCoaches.map(coach => (
              <FavoriteCoachCard
                key={coach.id}
                {...coach}
                onPress={onOpenCoach}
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
