import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { groupSessions } from '../../../state/catalog';
import { colors, layout } from '../../../theme/tokens';

interface GroupSessionDetailScreenProps {
  sessionId: string;
  onBack: () => void;
  onJoin: () => void;
  onViewCoach: () => void;
}

const participants = [
  require('../../../assets/images/participant-1.png'),
  require('../../../assets/images/participant-2.png'),
  require('../../../assets/images/participant-3.png'),
  require('../../../assets/images/participant-4.png'),
];

export function GroupSessionDetailScreen({
  sessionId,
  onBack,
  onJoin,
  onViewCoach,
}: GroupSessionDetailScreenProps) {
  const session =
    groupSessions.find(item => item.id === sessionId) ?? groupSessions[0];
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, layout.maxContentWidth);
  const heroHeight = contentWidth * (256 / 390);

  return (
    <View className="flex-1 bg-background">
      <View className="items-center bg-background/95">
        <View className="h-16 w-full max-w-content flex-row items-center px-5">
          <Pressable
            accessibilityLabel="Go back"
            accessibilityRole="button"
            className="h-11 w-11 items-start justify-center"
            hitSlop={4}
            onPress={onBack}
          >
            <MaterialCommunityIcons
              color={colors.primary}
              name="arrow-left"
              size={22}
            />
          </Pressable>
          <Text
            accessibilityRole="header"
            className="flex-1 text-center text-2xl font-bold leading-8 tracking-[-0.24px] text-text-brand"
          >
            Session Details
          </Text>
          <View className="h-11 w-11" />
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content">
          <View style={{ height: heroHeight }}>
            <Image
              accessibilityLabel="Players participating in a tennis group clinic"
              className="h-full w-full"
              resizeMode="cover"
              source={require('../../../assets/images/tennis-group-clinic.png')}
            />
            <View className="absolute right-4 top-4 rounded-full bg-primary px-3 py-1">
              <Text className="text-sm font-medium leading-5 tracking-[0.35px] text-white">
                GROUP CLINIC
              </Text>
            </View>
          </View>

          <View className="gap-6 px-5 pb-6 pt-6">
            <View className="gap-2">
              <Text
                accessibilityRole="header"
                className="text-[32px] font-bold leading-10 tracking-[-0.64px] text-text-brand"
              >
                {session.title}
              </Text>
              <DetailRow
                icon="calendar-month-outline"
                text={session.schedule}
              />
              <DetailRow
                icon="map-marker-outline"
                text="Riverside Courts, Court 3"
              />
            </View>

            <Pressable
              accessibilityLabel={`View ${session.coachName}`}
              accessibilityRole="button"
              className="flex-row items-center gap-4 rounded-xl bg-surface p-4"
              onPress={onViewCoach}
              style={({ pressed }) => [
                styles.card,
                { opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Image
                accessibilityLabel="Coach Sarah Miller"
                className="h-16 w-16 rounded-full border-2 border-icon-surface"
                source={require('../../../assets/images/sarah-miller.png')}
              />
              <View className="min-w-0 flex-1">
                <Text className="text-xl font-semibold leading-7 text-text-brand">
                  {session.coachName}
                </Text>
                <View className="flex-row flex-wrap items-center gap-1">
                  <MaterialCommunityIcons
                    color={colors.primary}
                    name="star"
                    size={15}
                  />
                  <Text className="text-sm font-medium leading-5 text-text-brand">
                    4.9 (120 reviews)
                  </Text>
                  <Text className="px-1 text-sm text-border-light">•</Text>
                  <Text className="text-sm font-medium leading-5 text-text-subtle">
                    USPTA Certified
                  </Text>
                </View>
              </View>
              <MaterialCommunityIcons
                color={colors.primary}
                name="chevron-right"
                size={23}
              />
            </Pressable>

            <View className="gap-3">
              <Text className="text-xl font-semibold leading-7 text-text-brand">
                About this session
              </Text>
              <Text className="text-base leading-[26px] text-text-muted">
                Focus on improving your baseline consistency and approach shots.
                This 90-minute clinic is designed for players who have a grasp
                of the fundamentals and are looking to increase rally tolerance
                and tactical awareness. Expect high-intensity feeding drills
                followed by situational match play points.
              </Text>
            </View>

            <View className="gap-3 rounded-xl border border-divider bg-subtle p-4">
              <View className="flex-row items-end justify-between gap-3">
                <View className="min-w-0 flex-1 gap-1">
                  <Text className="text-xl font-semibold leading-7 text-text-brand">
                    Availability
                  </Text>
                  <Text className="text-sm font-medium leading-5 text-text-muted">
                    {session.seatsLeft} seats left
                  </Text>
                </View>
                <View className="rounded-lg bg-ambient px-2 py-1">
                  <Text className="text-sm font-medium leading-5 text-text-brand">
                    High Demand
                  </Text>
                </View>
              </View>

              <View
                accessibilityLabel="9 of 12 seats are filled"
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: 12, now: 9 }}
                className="h-2 overflow-hidden rounded-full bg-divider"
              >
                <View className="h-full w-3/4 rounded-full bg-primary" />
              </View>

              <View className="gap-2 pt-1">
                <Text className="text-xs leading-4 tracking-[0.6px] text-text-subtle">
                  ALREADY JOINED
                </Text>
                <View className="h-10 flex-row items-center">
                  {participants.map((source, index) => (
                    <Image
                      key={index}
                      accessibilityIgnoresInvertColors
                      className={[
                        'h-10 w-10 rounded-full border-2 border-subtle',
                        index > 0 ? '-ml-3' : '',
                      ].join(' ')}
                      source={source}
                    />
                  ))}
                  <View className="-ml-3 h-10 w-10 items-center justify-center rounded-full border-2 border-subtle bg-icon-surface">
                    <Text className="text-xs leading-4 text-text-muted">
                      +5
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      <View className="items-center border-t border-divider bg-white px-5 py-4">
        <View className="w-full max-w-content flex-row items-center gap-5">
          <View>
            <Text className="text-xs leading-4 text-text-subtle">
              Price per person
            </Text>
            <Text className="text-[32px] font-bold leading-10 tracking-[-0.64px] text-text-brand">
              ${session.pricePerPerson}
            </Text>
          </View>
          <Pressable
            accessibilityLabel={`Join session for $${session.pricePerPerson}`}
            accessibilityRole="button"
            className="h-[52px] flex-1 items-center justify-center rounded-xl bg-primary"
            onPress={onJoin}
            style={({ pressed }) => [
              styles.button,
              { opacity: pressed ? 0.82 : 1 },
            ]}
          >
            <Text className="text-xl font-semibold leading-7 text-white">
              Plan Session
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function DetailRow({ icon, text }: { icon: string; text: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <MaterialCommunityIcons color={colors.textSubtle} name={icon} size={20} />
      <Text className="min-w-0 flex-1 text-base leading-6 text-text-muted">
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
});
