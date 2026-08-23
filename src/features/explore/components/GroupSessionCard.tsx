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
import type { GroupSessionSummary } from '../types';

interface GroupSessionCardProps {
  session: GroupSessionSummary;
  onJoin: (sessionId: string) => void;
}

export function GroupSessionCard({
  session,
  onJoin,
}: GroupSessionCardProps) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(280, width - 56);
  const isNearlyFull = session.seatsLeft <= 3;

  return (
    <View
      className="overflow-hidden rounded-2xl bg-surface"
      style={[styles.card, { width: cardWidth }]}
    >
      <View>
        <Image
          accessibilityLabel={session.title}
          className="w-full"
          resizeMode="cover"
          source={session.image}
          style={{ aspectRatio: 280 / 160 }}
        />
        <View className="absolute left-3 top-3 rounded bg-link px-2 py-1">
          <Text className="text-xs font-bold leading-4 tracking-[0.6px] text-white">
            GROUP
          </Text>
        </View>
        <View
          className={[
            'absolute bottom-3 right-3 rounded px-2 py-1',
            isNearlyFull ? 'bg-warning-surface' : 'bg-divider',
          ].join(' ')}
        >
          <Text
            className={[
              'text-xs font-bold leading-4',
              isNearlyFull ? 'text-warning-text' : 'text-text-muted',
            ].join(' ')}
          >
            {session.seatsLeft} seats left
          </Text>
        </View>
      </View>

      <View className="gap-3 p-4">
        <View className="gap-1">
          <Text className="text-base font-bold leading-6 text-text-brand">
            {session.title}
          </Text>
          <Text className="text-xs leading-4 text-text-subtle">
            with {session.coachName}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <MaterialCommunityIcons
            color={colors.textMuted}
            name="calendar-blank-outline"
            size={15}
          />
          <Text className="text-xs leading-4 text-text-muted">
            {session.schedule}
          </Text>
        </View>
        <View className="flex-row items-center justify-between border-t border-divider pt-2">
          <Text className="text-sm font-semibold leading-5 text-text-brand">
            ${session.pricePerPerson}
            <Text className="text-xs font-normal text-text-subtle">
              /person
            </Text>
          </Text>
          <Pressable
            accessibilityLabel={`Join ${session.title}`}
            accessibilityRole="button"
            className="min-h-8 items-center justify-center rounded-lg bg-primary px-4"
            onPress={() => onJoin(session.id)}
          >
            <Text className="text-sm font-medium leading-5 text-white">
              Join
            </Text>
          </Pressable>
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
