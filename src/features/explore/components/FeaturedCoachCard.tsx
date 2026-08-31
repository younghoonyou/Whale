import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../../theme/tokens';
import type { CoachSummary } from '../types';

interface FeaturedCoachCardProps {
  coach: CoachSummary;
  onBook: (coachId: string) => void;
  onPress: (coachId: string) => void;
}

export function FeaturedCoachCard({
  coach,
  onBook,
  onPress,
}: FeaturedCoachCardProps) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(280, width - 56);

  return (
    <Pressable
      accessibilityLabel={`View ${coach.name} profile`}
      accessibilityRole="button"
      className="overflow-hidden rounded-2xl bg-surface"
      onPress={() => onPress(coach.id)}
      style={({ pressed }) => [
        styles.card,
        { width: cardWidth, opacity: pressed ? 0.92 : 1 },
      ]}
    >
      <View>
        <Image
          accessibilityLabel={`${coach.name}, ${coach.description}`}
          className="w-full"
          resizeMode="cover"
          source={coach.image}
          style={{ aspectRatio: 280 / 160 }}
        />
        {coach.badge ? (
          <View
            className={[
              'absolute left-3 top-3 flex-row items-center gap-1 rounded px-2 py-1',
              coach.badge === 'VERIFIED' ? 'bg-primary' : 'bg-divider',
            ].join(' ')}
          >
            {coach.badge === 'VERIFIED' ? (
              <MaterialCommunityIcons
                color={colors.surface}
                name="shield-check-outline"
                size={12}
              />
            ) : null}
            <Text
              className={[
                'text-xs font-bold leading-4 tracking-[0.6px]',
                coach.badge === 'VERIFIED'
                  ? 'text-white'
                  : 'text-text-brand',
              ].join(' ')}
            >
              {coach.badge}
            </Text>
          </View>
        ) : null}
      </View>

      <View className="gap-3 p-4">
        <View className="gap-1">
          <View className="flex-row items-start justify-between">
            <Text className="text-base font-bold leading-6 text-text-brand">
              {coach.name}
            </Text>
            <View className="flex-row items-center gap-1">
              <MaterialCommunityIcons
                color={colors.rating}
                name="star"
                size={15}
              />
              <Text className="text-sm font-medium leading-5 text-text-muted">
                {coach.rating.toFixed(1)}
              </Text>
            </View>
          </View>
          <Text className="text-xs leading-4 text-text-subtle">
            {coach.description}
          </Text>
        </View>

        <View className="flex-row items-center gap-1">
          <MaterialCommunityIcons
            color={colors.textMuted}
            name="map-marker-outline"
            size={14}
          />
          <Text className="text-xs leading-4 text-text-muted">
            {coach.distanceKm.toFixed(1)} km
          </Text>
        </View>

        <View className="flex-row items-center justify-between border-t border-divider pt-2">
          <Text className="text-sm font-semibold leading-5 text-text-brand">
            From ${coach.hourlyRate}
            <Text className="text-xs font-normal text-text-subtle">/hour</Text>
          </Text>
          <Pressable
            accessibilityLabel={`Book ${coach.name}`}
            accessibilityRole="button"
            className="min-h-8 items-center justify-center rounded-lg bg-primary px-4"
            onPress={() => onBook(coach.id)}
          >
            <Text className="text-sm font-medium leading-5 text-white">
              Book
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
});
