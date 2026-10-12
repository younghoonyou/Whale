import { useState } from 'react';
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
import MapView, { Marker } from 'react-native-maps';

import { useLocalState } from '../../../state/LocalData';
import { coaches } from '../../../state/catalog';
import { VerificationBadge } from '../../../components/common/VerificationBadge';
import { colors, layout } from '../../../theme/tokens';

type PackageId = 'single' | 'five' | 'ten';

interface CoachDetailScreenProps {
  onBack: () => void;
  coachId: string;
  onBook: (label: string, price: number) => void;
  onMessage: () => void;
}

const packages = [
  { id: 'single', label: '1 session', price: 65 },
  {
    id: 'five',
    label: '5 sessions',
    price: 310,
    savings: 'Save $15',
    popular: true,
  },
  { id: 'ten', label: '10 sessions', price: 600, savings: 'Save $50' },
] as const;

const specialtiesBySport = {
  Tennis: ['Forehand', 'Backhand', 'Match Strategy', 'Footwork'],
  Fitness: ['Strength', 'Mobility', 'Technique', 'General Fitness'],
  Pickleball: ['Dinking', 'Positioning', 'Serve', 'Strategy'],
} as const;

const trainingLocation = {
  latitude: 49.226559,
  longitude: -123.018854,
  latitudeDelta: 0.008,
  longitudeDelta: 0.008,
};

export function CoachDetailScreen({
  onBack,
  coachId,
  onBook,
  onMessage,
}: CoachDetailScreenProps) {
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, layout.maxContentWidth);
  const heroHeight = Math.min(400, contentWidth * (400 / 390));
  const coach = coaches.find(item => item.id === coachId) ?? coaches[0];
  const specialties = specialtiesBySport[coach.sport];
  const [favoriteIds, setFavoriteIds] = useLocalState<string[]>(
    'favorites',
    [],
  );
  const isFavorite = favoriteIds.includes(coach.id);
  const coachPackages = packages.map(item => ({
    ...item,
    price:
      item.id === 'single'
        ? coach.hourlyRate
        : item.id === 'five'
        ? coach.hourlyRate * 5 - 15
        : coach.hourlyRate * 10 - 50,
  }));
  const [selectedPackage, setSelectedPackage] = useState<PackageId>('five');

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-6"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content">
          <View style={{ height: heroHeight }}>
            <Image
              accessibilityLabel={coach.name}
              className="absolute inset-0 h-full w-full"
              resizeMode="cover"
              source={coach.image}
            />
            <View className="absolute inset-0 bg-primary/20" />
            <View className="absolute bottom-0 left-0 right-0 h-44 bg-primary/60" />

            <View className="flex-row items-center justify-between px-5 pt-4">
              <CircleIconButton
                accessibilityLabel="Go back"
                icon="arrow-left"
                onPress={onBack}
              />
              <CircleIconButton
                accessibilityLabel={
                  isFavorite
                    ? `Remove ${coach.name} from favorites`
                    : `Add ${coach.name} to favorites`
                }
                icon={isFavorite ? 'heart' : 'heart-outline'}
                onPress={() =>
                  setFavoriteIds(current =>
                    isFavorite
                      ? current.filter(id => id !== coach.id)
                      : [...current, coach.id],
                  )
                }
              />
            </View>

            <View className="absolute bottom-0 left-0 right-0 gap-1 px-5 pb-6">
              {coach.badge === 'VERIFIED' ? (
                <View className="self-start">
                  <VerificationBadge compact />
                </View>
              ) : null}
              <Text className="text-2xl font-bold leading-8 text-white">
                {coach.name}
              </Text>
              <Text className="text-base leading-6 text-white/90">
                {coach.title} · {coach.sport}
              </Text>
            </View>
          </View>

          <View className="-mt-4 gap-6 px-5">
            <View className="flex-row gap-2">
              <StatCard
                icon="star"
                label="Rating"
                value={String(coach.rating)}
              />
              <StatCard
                icon="map-marker-outline"
                label={coach.location}
                value={`${coach.distanceKm} km`}
              />
            </View>

            <Card>
              <CardTitle>About</CardTitle>
              <Text className="text-base leading-[26px] text-text-muted">
                Local {coach.sport.toLowerCase()} coach focused on clear,
                practical instruction and helping learners build confidence.
              </Text>
              <View className="mt-1 flex-row border-t border-divider pt-5">
                <InfoColumn
                  label="EXPERIENCE"
                  value={`${coach.experienceYears} years\ncoaching`}
                />
                <InfoColumn label="SPORT" value={coach.sport} />
              </View>
            </Card>

            <Card>
              <CardTitle>Specialties</CardTitle>
              <View className="flex-row flex-wrap gap-2">
                {specialties.map(specialty => (
                  <View
                    key={specialty}
                    className="rounded-full border border-border-strong bg-surface px-4 py-2"
                  >
                    <Text className="text-sm font-medium leading-5 text-text-brand">
                      {specialty}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>

            {coach.credential?.status === 'verified' ? (
              <View
                className="gap-4 rounded-lg border border-border bg-surface p-5"
                style={styles.card}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-3">
                    <View className="h-11 w-11 items-center justify-center rounded-md bg-primary-soft">
                      <MaterialCommunityIcons
                        color={colors.primary}
                        name="certificate-outline"
                        size={22}
                      />
                    </View>
                    <View>
                      <Text className="text-xs font-medium uppercase tracking-[0.6px] text-text-subtle">
                        Coaching credential
                      </Text>
                      <Text className="text-base font-semibold text-text-brand">
                        {coach.credential.name}
                      </Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons
                    color={colors.primary}
                    name="check-decagram"
                    size={20}
                  />
                </View>
                <View className="border-t border-divider pt-3">
                  <Text className="text-xs text-text-muted">Issuer</Text>
                  <Text className="mt-1 text-sm font-medium text-text-primary">
                    {coach.credential.issuer}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <MaterialCommunityIcons
                    color={colors.link}
                    name="check-decagram"
                    size={13}
                  />
                  <Text className="text-sm leading-5 text-link">
                    Verified Coach
                  </Text>
                </View>
              </View>
            ) : null}

            <Card>
              <CardTitle>Pricing</CardTitle>
              <View className="gap-3">
                {coachPackages.map(item => {
                  const isSelected = item.id === selectedPackage;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityLabel={`${item.label}, $${item.price}`}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      className={[
                        'min-h-[58px] flex-row items-center justify-between overflow-hidden rounded-lg border px-3 py-3',
                        isSelected
                          ? 'border-2 border-primary bg-subtle'
                          : 'border-border-strong bg-background',
                      ].join(' ')}
                      onPress={() => setSelectedPackage(item.id)}
                    >
                      <View className="flex-row items-center gap-3">
                        <View
                          className={[
                            'h-5 w-5 items-center justify-center rounded-full border',
                            isSelected
                              ? 'border-primary bg-primary'
                              : 'border-primary bg-transparent',
                          ].join(' ')}
                        >
                          {isSelected ? (
                            <MaterialCommunityIcons
                              color={colors.surface}
                              name="check"
                              size={12}
                            />
                          ) : null}
                        </View>
                        <View>
                          <Text
                            className={[
                              'text-base leading-6 text-text-brand',
                              isSelected ? 'font-medium' : '',
                            ].join(' ')}
                          >
                            {item.label}
                          </Text>
                          {'savings' in item ? (
                            <Text className="text-sm leading-5 text-secondary">
                              {item.savings}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                      <Text className="text-base leading-6 text-text-brand">
                        ${item.price}
                      </Text>
                      {'popular' in item && item.popular ? (
                        <View className="absolute right-0 top-0 rounded-bl-lg bg-primary px-2 py-0.5">
                          <Text className="text-[9px] font-bold leading-3 tracking-[0.45px] text-white">
                            POPULAR
                          </Text>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </Card>

            <Card>
              <CardTitle>Training Location</CardTitle>
              <View className="flex-row gap-3">
                <MaterialCommunityIcons
                  color={colors.primary}
                  name="map-marker-outline"
                  size={20}
                />
                <View className="min-w-0 flex-1">
                  <Text className="text-base leading-6 text-text-brand">
                    Central Park Tennis Courts
                  </Text>
                  <Text className="text-sm leading-5 text-text-muted">
                    3883 Imperial St, Burnaby, BC
                  </Text>
                </View>
              </View>
              <View className="h-32 w-full overflow-hidden rounded-lg">
                <MapView
                  accessibilityLabel="Map showing Central Park Tennis Courts"
                  initialRegion={trainingLocation}
                  mapType="standard"
                  style={styles.map}
                >
                  <Marker
                    coordinate={trainingLocation}
                    description="3883 Imperial St, Burnaby, BC"
                    title="Central Park Tennis Courts"
                  />
                </MapView>
              </View>
            </Card>
          </View>
        </View>
      </ScrollView>

      <View className="items-center border-t border-divider bg-white/95 px-5 py-4">
        <View className="w-full max-w-content flex-row gap-3">
          <Pressable
            accessibilityRole="button"
            className="h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary"
            onPress={() => {
              const selected = coachPackages.find(
                item => item.id === selectedPackage,
              )!;
              onBook(selected.label, selected.price);
            }}
            style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })}
          >
            <Text className="text-base leading-6 text-white">
              Plan training
            </Text>
            <Text className="text-sm leading-5 text-white/70">
              (${coach.hourlyRate}/hr)
            </Text>
          </Pressable>
          <Pressable
            accessibilityLabel={`Message ${coach.name}`}
            accessibilityRole="button"
            className="h-[52px] w-[52px] items-center justify-center rounded-xl bg-ambient"
            onPress={onMessage}
          >
            <MaterialCommunityIcons
              color={colors.primary}
              name="message-outline"
              size={21}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

interface CircleIconButtonProps {
  accessibilityLabel: string;
  icon: string;
  onPress: () => void;
}

function CircleIconButton({
  accessibilityLabel,
  icon,
  onPress,
}: CircleIconButtonProps) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className="h-10 w-10 items-center justify-center rounded-full bg-white/90"
      hitSlop={4}
      onPress={onPress}
      style={styles.headerButton}
    >
      <MaterialCommunityIcons color={colors.primary} name={icon} size={20} />
    </Pressable>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <View
      className="flex-1 items-center justify-center rounded-xl bg-surface p-4"
      style={styles.card}
    >
      <View className="mb-1 flex-row items-center gap-1">
        <MaterialCommunityIcons
          color={icon === 'star' ? colors.rating : colors.primary}
          name={icon}
          size={16}
        />
        <Text className="text-base leading-6 text-text-brand">{value}</Text>
      </View>
      <Text className="text-sm leading-5 text-text-muted">{label}</Text>
    </View>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <View className="gap-3 rounded-xl bg-surface p-5" style={styles.card}>
      {children}
    </View>
  );
}

function CardTitle({ children }: { children: string }) {
  return (
    <Text className="text-base leading-6 text-text-brand">{children}</Text>
  );
}

function InfoColumn({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 gap-1 pr-2">
      <Text className="text-xs font-semibold leading-4 tracking-[0.6px] text-text-subtle">
        {label}
      </Text>
      <Text className="text-sm leading-5 text-text-brand">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  headerButton: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
});
