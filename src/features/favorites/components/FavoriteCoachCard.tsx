import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../../theme/tokens';

interface FavoriteCoachCardProps {
  name: string;
  description: string;
  rating: number;
  sport: string;
  location: string;
  image: number;
  badge: 'VERIFIED COACH' | 'NEW';
  onPress: () => void;
  onRemoveFavorite: () => void;
}

export function FavoriteCoachCard({
  name,
  description,
  rating,
  sport,
  location,
  image,
  badge,
  onPress,
  onRemoveFavorite,
}: FavoriteCoachCardProps) {
  return (
    <Pressable
      accessibilityLabel={`View ${name}'s coach profile`}
      accessibilityRole="button"
      className="overflow-hidden rounded-xl bg-surface"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { opacity: pressed ? 0.86 : 1 },
      ]}
    >
      <View>
        <Image
          accessibilityLabel={name}
          className="w-full"
          resizeMode="cover"
          source={image}
          style={styles.image}
        />
        <Pressable
          accessibilityLabel={`Remove ${name} from favorites`}
          accessibilityRole="button"
          className="absolute right-4 top-4 h-11 w-11 items-center justify-center rounded-full bg-surface/90"
          onPress={event => {
            event.stopPropagation();
            onRemoveFavorite();
          }}
        >
          <MaterialCommunityIcons color={colors.alert} name="heart" size={25} />
        </Pressable>
        <View
          className={[
            'absolute bottom-4 left-4 rounded-sm px-2 py-1',
            badge === 'VERIFIED COACH' ? 'bg-primary' : 'bg-surface',
          ].join(' ')}
        >
          <Text
            className={[
              'text-xs font-bold leading-4 tracking-[0.6px]',
              badge === 'VERIFIED COACH'
                ? 'text-white'
                : 'text-text-primary',
            ].join(' ')}
          >
            {badge}
          </Text>
        </View>
      </View>

      <View className="gap-3 p-4">
        <View className="flex-row items-start justify-between gap-4">
          <View className="min-w-0 flex-1">
            <Text className="text-xl font-semibold leading-7 text-text-primary">
              {name}
            </Text>
            <Text className="text-base leading-6 text-text-muted">
              {description}
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <MaterialCommunityIcons
              color={colors.link}
              name="star"
              size={17}
            />
            <Text className="text-sm font-medium leading-5 text-text-muted">
              {rating.toFixed(1)}
            </Text>
          </View>
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Tag label={sport} />
          <Tag label={location} />
        </View>
      </View>
    </Pressable>
  );
}

function Tag({ label }: { label: string }) {
  return (
    <View className="rounded-full border border-border-light px-2 py-1">
      <Text className="text-xs leading-4 text-text-muted">{label}</Text>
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
  image: {
    aspectRatio: 350 / 192,
  },
});
