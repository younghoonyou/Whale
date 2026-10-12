import {
  Image,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { VerificationBadge } from '../../../components/common/VerificationBadge';
import { colors, shadows } from '../../../theme/tokens';
import type { CoachSummary } from '../../explore/types';

interface CoachCardProps {
  coach: CoachSummary;
  onPress: (coachId: string) => void;
  onBook?: (coachId: string) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (coachId: string) => void;
  layout?: 'featured' | 'list';
}

export function CoachCard({
  coach,
  onPress,
  onBook,
  isFavorite,
  onToggleFavorite,
  layout = 'list',
}: CoachCardProps) {
  const { width } = useWindowDimensions();
  const featuredWidth = Math.min(304, width - 56);
  const isFeatured = layout === 'featured';

  return (
    <Pressable
      accessibilityLabel={`View ${coach.name} profile`}
      accessibilityRole="button"
      className={[
        'overflow-hidden rounded-lg border border-border bg-surface',
        isFeatured ? '' : 'w-full',
      ].join(' ')}
      onPress={() => onPress(coach.id)}
      style={({ pressed }) => [
        shadows.card,
        isFeatured ? { width: featuredWidth } : null,
        { opacity: pressed ? 0.92 : 1 },
      ]}
    >
      <View
        className={isFeatured ? '' : 'min-h-[188px] flex-row items-stretch'}
      >
        <View
          className={
            isFeatured
              ? 'relative bg-surface-secondary'
              : 'relative w-[112px] overflow-hidden bg-surface-secondary'
          }
        >
          <Image
            accessibilityLabel={`${coach.name}, ${coach.title}`}
            className={isFeatured ? 'w-full' : 'absolute inset-0 h-full w-full'}
            resizeMode="cover"
            source={coach.image}
            style={isFeatured ? { aspectRatio: 304 / 174 } : undefined}
          />
          {coach.badge === 'VERIFIED' ? (
            <View className="absolute left-3 top-3">
              <VerificationBadge compact />
            </View>
          ) : coach.badge === 'NEW' ? (
            <View className="absolute left-3 top-3 rounded-full bg-surface px-2 py-1">
              <Text className="text-[10px] font-bold text-text-brand">NEW</Text>
            </View>
          ) : null}
        </View>

        <View
          className={[
            'min-w-0 flex-1',
            isFeatured ? 'gap-3 p-4' : 'justify-between gap-3 p-4',
          ].join(' ')}
        >
          <View className="gap-1">
            <View className="flex-row items-start justify-between gap-3">
              <View className="min-w-0 flex-1">
                <Text
                  className="text-lg font-bold leading-6 text-text-brand"
                  numberOfLines={1}
                >
                  {coach.name}
                </Text>
                <Text
                  className="text-sm leading-5 text-text-secondary"
                  numberOfLines={1}
                >
                  {coach.title}
                </Text>
              </View>
              {onToggleFavorite ? (
                <Pressable
                  accessibilityLabel={
                    isFavorite
                      ? `Remove ${coach.name} from favorites`
                      : `Add ${coach.name} to favorites`
                  }
                  accessibilityRole="button"
                  className="h-11 w-11 items-center justify-center rounded-full bg-surface-secondary"
                  onPress={event => {
                    event.stopPropagation();
                    onToggleFavorite(coach.id);
                  }}
                >
                  <MaterialCommunityIcons
                    color={isFavorite ? colors.alert : colors.textMuted}
                    name={isFavorite ? 'heart' : 'heart-outline'}
                    size={22}
                  />
                </Pressable>
              ) : null}
            </View>

            <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
              <MaterialCommunityIcons
                color={colors.rating}
                name="star"
                size={15}
              />
              <Text className="text-sm font-semibold text-text-primary">
                {coach.rating.toFixed(1)}
              </Text>
              <Text className="text-xs text-text-subtle">
                ({coach.reviewCount}) · {coach.experienceYears} years experience
              </Text>
            </View>
            <View className="mt-1 flex-row items-center gap-1.5">
              <MaterialCommunityIcons
                color={colors.textSubtle}
                name="map-marker-outline"
                size={15}
              />
              <Text className="text-xs text-text-secondary">
                {coach.location} · {coach.distanceKm.toFixed(1)} km
              </Text>
            </View>
          </View>

          <View className="flex-row items-end justify-between border-t border-divider pt-3">
            <View>
              <Text className="text-[10px] font-medium uppercase tracking-[0.6px] text-text-subtle">
                From
              </Text>
              <Text className="text-base font-bold text-text-brand">
                ${coach.hourlyRate}
                <Text className="text-xs font-normal text-text-subtle">
                  {' '}
                  / hour
                </Text>
              </Text>
            </View>
            {onBook ? (
              <Pressable
                accessibilityLabel={`Book ${coach.name}`}
                accessibilityRole="button"
                className="min-h-11 items-center justify-center rounded-md bg-primary px-5"
                onPress={event => {
                  event.stopPropagation();
                  onBook(coach.id);
                }}
                style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })}
              >
                <Text className="text-sm font-semibold text-white">Book</Text>
              </Pressable>
            ) : (
              <View className="rounded-full bg-surface-secondary px-3 py-1.5">
                <Text className="text-xs font-medium text-text-brand">
                  {coach.sport}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </Pressable>
  );
}
