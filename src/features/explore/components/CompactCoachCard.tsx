import { Image, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../../theme/tokens';
import type { CoachSummary } from '../types';

interface CompactCoachCardProps {
  coach: CoachSummary;
}

export function CompactCoachCard({ coach }: CompactCoachCardProps) {
  return (
    <View
      className="w-full flex-row gap-4 rounded-2xl bg-surface p-3"
      style={styles.card}
    >
      <Image
        accessibilityLabel={coach.name}
        className="h-20 w-20 rounded-xl"
        resizeMode="cover"
        source={coach.image}
      />
      <View className="flex-1 justify-between py-1">
        <View className="flex-row items-start justify-between">
          <View className="flex-1">
            <View className="flex-row items-center gap-1">
              <Text className="text-base font-bold leading-6 text-text-brand">
                {coach.name}
              </Text>
              {coach.badge === 'VERIFIED' ? (
                <MaterialCommunityIcons
                  color={colors.link}
                  name="check-decagram-outline"
                  size={14}
                />
              ) : null}
            </View>
            <Text className="text-xs leading-4 text-text-subtle">
              {coach.description}
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <MaterialCommunityIcons
              color={colors.rating}
              name="star"
              size={14}
            />
            <Text className="text-sm font-medium leading-5 text-text-muted">
              {coach.rating.toFixed(1)}
            </Text>
          </View>
        </View>

        <View className="flex-row items-end justify-between">
          <Text className="text-sm font-semibold leading-5 text-text-brand">
            ${coach.hourlyRate}
            <Text className="text-xs font-normal text-text-subtle">/hr</Text>
          </Text>
          <View className="flex-row items-center gap-1">
            <MaterialCommunityIcons
              color={colors.textMuted}
              name="map-marker-outline"
              size={12}
            />
            <Text className="text-xs leading-4 text-text-muted">
              {coach.distanceKm.toFixed(1)} km
            </Text>
          </View>
        </View>
      </View>
    </View>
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
