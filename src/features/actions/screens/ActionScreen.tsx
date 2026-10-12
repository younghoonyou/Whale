import { mockBlockedUsers } from '../../profile/screens/BlockedUsersScreen';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import { TaskHeader } from '../../../components/navigation/TaskHeader';
import { useLocalState } from '../../../state/LocalData';
import { coaches, groupSessions } from '../../../state/catalog';
import type { Plan } from '../../training/types';
import { SearchField } from '../../../components/common/SearchField';
import { EmptyState } from '../../../components/common/EmptyState';
import { SelectableChip } from '../../../components/common/SelectableChip';
import { CoachCard } from '../../coaches/components/CoachCard';
import { colors, shadows } from '../../../theme/tokens';
import {
  defaultCoachFilters,
  normalizeCoachFilters,
  type CoachFilters,
  type CoachSportFilter,
} from '../../explore/filters';

const sportFilters: readonly CoachSportFilter[] = [
  'All',
  'Fitness',
  'Tennis',
  'Pickleball',
];
const distanceOptions = ['5', '10', '25', '50'] as const;

export function ActionButton({
  label,
  onPress,
  disabled = false,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      className={[
        'min-h-11 items-center justify-center rounded-md px-4',
        variant === 'primary'
          ? 'bg-primary'
          : 'border border-border bg-surface',
      ].join(' ')}
      style={({ pressed }) => ({
        opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
        transform: [{ scale: pressed && !disabled ? 0.98 : 1 }],
      })}
      onPress={onPress}
    >
      <Text
        className={[
          'text-center text-sm font-semibold',
          variant === 'primary' ? 'text-white' : 'text-text-brand',
        ].join(' ')}
      >
        {label}
      </Text>
    </Pressable>
  );
}
function Field({
  label,
  value,
  onChange,
  keyboardType,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  keyboardType?: KeyboardTypeOptions;
}) {
  return (
    <View className="gap-2">
      <Text>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        keyboardType={keyboardType}
        className="rounded-lg border border-border-light p-4 text-text-primary"
      />
    </View>
  );
}

function DirectorySessionRow({
  session,
  onPress,
}: {
  session: (typeof groupSessions)[number];
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={`View ${session.title}`}
      accessibilityRole="button"
      className="min-h-[116px] flex-row overflow-hidden rounded-lg border border-border bg-surface"
      onPress={onPress}
      style={({ pressed }) => [shadows.card, { opacity: pressed ? 0.84 : 1 }]}
    >
      <Image
        accessibilityLabel={session.title}
        className="w-[108px]"
        resizeMode="cover"
        source={session.image}
      />
      <View className="min-w-0 flex-1 justify-between p-4">
        <View>
          <Text
            className="text-base font-bold leading-6 text-text-brand"
            numberOfLines={2}
          >
            {session.title}
          </Text>
          <Text className="mt-0.5 text-xs text-text-secondary">
            with {session.coachName}
          </Text>
        </View>
        <View className="mt-3 flex-row items-end justify-between gap-2">
          <View className="flex-row items-center gap-1.5">
            <Text className="text-xs text-text-secondary">
              {session.schedule}
            </Text>
          </View>
          <Text className="text-sm font-bold text-text-brand">
            ${session.pricePerPerson}
            <Text className="text-xs font-normal text-text-subtle">
              /person
            </Text>
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function FilterTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <View>
      <Text className="text-base font-bold leading-6 text-text-brand">
        {title}
      </Text>
      <Text className="mt-1 text-sm leading-5 text-text-secondary">
        {description}
      </Text>
    </View>
  );
}

function FilterToggle({
  label,
  description,
  value,
  onValueChange,
}: {
  label: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View className="min-h-[76px] flex-row items-center gap-4 px-4 py-3">
      <View className="min-w-0 flex-1">
        <Text className="text-sm font-semibold text-text-primary">{label}</Text>
        <Text className="mt-0.5 text-xs leading-4 text-text-secondary">
          {description}
        </Text>
      </View>
      <Switch
        accessibilityLabel={label}
        accessibilityRole="switch"
        accessibilityState={{ checked: value }}
        ios_backgroundColor={colors.border}
        onValueChange={onValueChange}
        thumbColor={colors.surface}
        trackColor={{ false: colors.border, true: colors.primary }}
        value={value}
      />
    </View>
  );
}

export function ActionScreen({
  title,
  onBack,
  onCoach,
  onSession,
  onTraining,
  planTitle,
  planId,
}: {
  title: string;
  onBack: () => void;
  onCoach: (id: string) => void;
  onSession: (id: string) => void;
  onTraining: () => void;
  planTitle?: string;
  planId?: string;
}) {
  const [location, setLocation] = useLocalState('location', 'Burnaby, BC');
  const [storedFilters, setFilters] = useLocalState<
    Partial<CoachFilters> & { rate?: string; distance?: string }
  >('filters', defaultCoachFilters);
  const filters = normalizeCoachFilters(storedFilters);
  const [photo, setPhoto] = useLocalState('photo', 0);
  const [plans, setPlans] = useLocalState<Plan[]>('plans', []);
  const [privacy, setPrivacy] = useLocalState('privacy', {
    activity: false,
    profile: true,
  });
  const [blocked, setBlocked] = useLocalState<string[]>(
    'blocked',
    mockBlockedUsers,
  );
  const [archived, setArchived] = useLocalState<string[]>('archived', []);
  const existing = plans.find(plan => plan.id === planId);
  const [value, setValue] = useState(
    title === 'Location' ? location : existing?.date ?? '',
  );
  const [sport, setSport] = useState<CoachSportFilter>(filters.sport);
  const [minRate, setMinRate] = useState(filters.minRate);
  const [maxRate, setMaxRate] = useState(filters.maxRate);
  const [maxDistance, setMaxDistance] = useState(filters.maxDistance);
  const [courtIncludedOnly, setCourtIncludedOnly] = useState(
    filters.courtIncludedOnly,
  );
  const [groupEnabled, setGroupEnabled] = useState(filters.groupEnabled);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState('');
  const isDirectory = ['Search', 'All coaches', 'All group sessions'].includes(
    title,
  );
  const isPlan = [
    'Plan training',
    'Plan group session',
    'Reschedule plan',
    'Schedule next session',
  ].includes(title);
  const [debouncedSearch, setDebouncedSearch] = useState(value);
  const [isSearching, setIsSearching] = useState(false);
  useEffect(() => {
    if (!isDirectory || value === debouncedSearch) {
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const timeout = setTimeout(() => {
      setDebouncedSearch(value);
      setIsSearching(false);
    }, 300);
    return () => clearTimeout(timeout);
  }, [debouncedSearch, isDirectory, value]);
  const query = debouncedSearch.trim().toLowerCase();
  const visibleCoaches = coaches.filter(coach =>
    `${coach.name} ${coach.description} ${coach.title} ${coach.sport}`
      .toLowerCase()
      .includes(query),
  );
  const visibleSessions = groupSessions.filter(session =>
    `${session.title} ${session.coachName}`.toLowerCase().includes(query),
  );
  const resultCount =
    title === 'All group sessions'
      ? visibleSessions.length
      : title === 'All coaches'
      ? visibleCoaches.length
      : visibleCoaches.length + visibleSessions.length;
  return (
    <View className="flex-1 bg-background">
      <TaskHeader title={title} onBack={onBack} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-5 p-5"
      >
        {error && title !== 'Filters' ? (
          <Text accessibilityRole="alert">{error}</Text>
        ) : null}
        {title === 'Location' ? (
          <>
            <Field
              label="City or neighborhood"
              value={value}
              onChange={setValue}
            />
            <Text>
              Sets your preferred training location. The sample directory is
              based in Burnaby.
            </Text>
            <ActionButton
              label="Save location"
              disabled={!value.trim()}
              onPress={() => {
                setLocation(value.trim());
                onBack();
              }}
            />
          </>
        ) : null}
        {title === 'Filters' ? (
          <View className="w-full max-w-content self-center gap-6">
            <View className="gap-3">
              <FilterTitle
                title="Sport"
                description="Choose the type of coaching you want."
              />
              <View className="flex-row flex-wrap gap-2">
                {sportFilters.map(option => (
                  <SelectableChip
                    key={option}
                    isSelected={sport === option}
                    label={option}
                    onPress={() => setSport(option)}
                  />
                ))}
              </View>
            </View>

            <View className="h-px bg-divider" />

            <View className="gap-3">
              <FilterTitle
                title="Price range"
                description="Set your preferred hourly coaching rate."
              />
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Field
                    keyboardType="decimal-pad"
                    label="Minimum hourly rate"
                    onChange={setMinRate}
                    value={minRate}
                  />
                </View>
                <View className="flex-1">
                  <Field
                    keyboardType="decimal-pad"
                    label="Maximum hourly rate"
                    onChange={setMaxRate}
                    value={maxRate}
                  />
                </View>
              </View>
            </View>

            <View className="h-px bg-divider" />

            <View className="gap-3">
              <FilterTitle
                title="Distance"
                description="Maximum distance from your preferred location."
              />
              <View className="flex-row flex-wrap gap-2">
                {distanceOptions.map(option => (
                  <SelectableChip
                    key={option}
                    isSelected={maxDistance === option}
                    label={`${option} km`}
                    onPress={() => setMaxDistance(option)}
                  />
                ))}
              </View>
            </View>

            <View className="h-px bg-divider" />

            <View className="overflow-hidden rounded-lg border border-border bg-surface">
              <FilterToggle
                description="Only show coaches who arrange and include the court."
                label="Court fee included"
                onValueChange={setCourtIncludedOnly}
                value={courtIncludedOnly}
              />
              <View className="h-px bg-divider" />
              <FilterToggle
                description="Include available group training sessions in Explore."
                label="Show group sessions"
                onValueChange={setGroupEnabled}
                value={groupEnabled}
              />
            </View>

            {error ? (
              <Text accessibilityRole="alert" className="text-sm text-alert">
                {error}
              </Text>
            ) : null}
            <View className="flex-row gap-3">
              <View className="flex-1">
                <ActionButton
                  label="Reset"
                  variant="secondary"
                  onPress={() => {
                    setSport(defaultCoachFilters.sport);
                    setMinRate(defaultCoachFilters.minRate);
                    setMaxRate(defaultCoachFilters.maxRate);
                    setMaxDistance(defaultCoachFilters.maxDistance);
                    setCourtIncludedOnly(defaultCoachFilters.courtIncludedOnly);
                    setGroupEnabled(defaultCoachFilters.groupEnabled);
                    setError('');
                  }}
                />
              </View>
              <View className="flex-1">
                <ActionButton
                  label="Apply filters"
                  onPress={() => {
                    if (
                      !minRate.trim() ||
                      !maxRate.trim() ||
                      !Number.isFinite(Number(minRate)) ||
                      !Number.isFinite(Number(maxRate)) ||
                      Number(minRate) < 0 ||
                      Number(maxRate) < Number(minRate) ||
                      Number(maxDistance) <= 0
                    ) {
                      setError(
                        'Enter a valid price range. Maximum price must be at least the minimum.',
                      );
                      return;
                    }
                    setFilters({
                      sport,
                      minRate,
                      maxRate,
                      maxDistance,
                      courtIncludedOnly,
                      groupEnabled,
                    });
                    onBack();
                  }}
                />
              </View>
            </View>
          </View>
        ) : null}
        {isDirectory ? (
          <View className="w-full max-w-content self-center gap-5">
            <SearchField
              placeholder="Search coaches and sessions"
              value={value}
              onChangeText={setValue}
            />
            <View className="flex-row items-end justify-between">
              <View>
                <Text className="text-xl font-bold leading-7 text-text-brand">
                  {title === 'All coaches'
                    ? 'All coaches'
                    : title === 'All group sessions'
                    ? 'Group sessions'
                    : 'Directory'}
                </Text>
                <Text className="mt-1 text-sm text-text-secondary">
                  {isSearching
                    ? 'Updating results…'
                    : `${resultCount} result${resultCount === 1 ? '' : 's'}`}
                </Text>
              </View>
            </View>

            {isSearching ? (
              <View
                accessibilityLabel="Searching directory"
                accessibilityRole="progressbar"
                className="items-center justify-center gap-3 py-16"
              >
                <ActivityIndicator color={colors.primary} size="small" />
                <Text className="text-sm text-text-secondary">Searching…</Text>
              </View>
            ) : (
              <>
                {title !== 'All group sessions' && visibleCoaches.length ? (
                  <View className="gap-4">
                    {title === 'Search' ? (
                      <Text className="text-sm font-semibold uppercase tracking-[0.7px] text-text-subtle">
                        Coaches
                      </Text>
                    ) : null}
                    {visibleCoaches.map(coach => (
                      <CoachCard
                        key={coach.id}
                        coach={coach}
                        onPress={onCoach}
                      />
                    ))}
                  </View>
                ) : null}

                {title !== 'All coaches' && visibleSessions.length ? (
                  <View className="gap-4">
                    {title === 'Search' ? (
                      <Text className="text-sm font-semibold uppercase tracking-[0.7px] text-text-subtle">
                        Group sessions
                      </Text>
                    ) : null}
                    {visibleSessions.map(session => (
                      <DirectorySessionRow
                        key={session.id}
                        onPress={() => onSession(session.id)}
                        session={session}
                      />
                    ))}
                  </View>
                ) : null}

                {!resultCount ? (
                  <EmptyState
                    description="Try another coach name, sport, or skill."
                    icon="magnify-close"
                    title="No results found"
                  />
                ) : null}
              </>
            )}
          </View>
        ) : null}
        {title === 'Profile photo' ? (
          <>
            <Text>Choose a profile image for this device.</Text>
            {[
              require('../../../assets/images/profile-hoon.png'),
              require('../../../assets/images/profile-personal-info.png'),
            ].map((source, index) => (
              <Pressable
                key={index}
                accessibilityRole="radio"
                accessibilityLabel={`Profile image ${index + 1}`}
                accessibilityState={{ selected: photo === index }}
                onPress={() => setPhoto(index)}
              >
                <Image source={source} className="h-24 w-24 rounded-full" />
                <Text>{photo === index ? 'Selected' : 'Choose image'}</Text>
              </Pressable>
            ))}
            <ActionButton label="Done" onPress={onBack} />
          </>
        ) : null}
        {isPlan ? (
          <>
            <Text className="text-xl font-semibold">
              {planTitle ?? existing?.title ?? 'Training session'}
            </Text>
            <Text>
              Save a personal plan on this device. This does not reserve a
              coach, change a booking, or take payment.
            </Text>
            <Field
              label="Date and time (YYYY-MM-DD HH:mm)"
              value={value}
              onChange={setValue}
            />
            <Field label="Training notes" value={notes} onChange={setNotes} />
            <ActionButton
              label="Save training plan"
              onPress={() => {
                const date = new Date(value.replace(' ', 'T'));
                if (
                  !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value) ||
                  !Number.isFinite(date.getTime()) ||
                  date <= new Date() ||
                  date.getDate() !== Number(value.slice(8, 10))
                ) {
                  setError('Choose a valid future date and time.');
                  return;
                }
                const plan = {
                  id: planId ?? String(Date.now()),
                  title: planTitle ?? existing?.title ?? 'Training session',
                  date: value,
                  notes: notes.trim(),
                };
                setPlans(current => [
                  ...current.filter(item => item.id !== plan.id),
                  plan,
                ]);
                onTraining();
              }}
            />
          </>
        ) : null}
        {title === 'Privacy Settings' ? (
          <>
            <Text>
              Preferences saved on this device. Online profile sharing is not
              enabled.
            </Text>
            <Text>Show my activity</Text>
            <Switch
              accessibilityLabel="Show my activity"
              value={privacy.activity}
              onValueChange={activity =>
                setPrivacy(current => ({ ...current, activity }))
              }
            />
            <Text>Visible profile</Text>
            <Switch
              accessibilityLabel="Visible profile"
              value={privacy.profile}
              onValueChange={profile =>
                setPrivacy(current => ({ ...current, profile }))
              }
            />
          </>
        ) : null}
        {title === 'Blocked Users' ? (
          <>
            {!blocked.length ? (
              <Text>No blocked conversations.</Text>
            ) : (
              blocked.map(name => (
                <ActionButton
                  key={name}
                  label={`Unblock ${name}`}
                  onPress={() =>
                    setBlocked(current => current.filter(item => item !== name))
                  }
                />
              ))
            )}
          </>
        ) : null}
        {title === 'Conversation options' ? (
          <>
            <ActionButton
              label={
                archived.includes(planTitle ?? '')
                  ? 'Unarchive conversation'
                  : 'Archive conversation'
              }
              onPress={() => {
                const name = planTitle ?? '';
                setArchived(current =>
                  current.includes(name)
                    ? current.filter(item => item !== name)
                    : [...current, name],
                );
                onBack();
              }}
            />
            <ActionButton
              label={
                blocked.includes(planTitle ?? '')
                  ? 'Unblock conversation'
                  : 'Block conversation'
              }
              onPress={() => {
                const name = planTitle ?? '';
                setBlocked(current =>
                  current.includes(name)
                    ? current.filter(item => item !== name)
                    : [...current, name],
                );
                onBack();
              }}
            />
          </>
        ) : null}
        {title === 'Get help' ? (
          <>
            <Text className="text-xl">Using Whale</Text>
            <Text>
              Search the sample directory to find coaches. Save favorites with
              the heart button. Training plans, profile edits, and preferences
              are saved on this device.
            </Text>
            <ActionButton
              label="Find a coach"
              onPress={() => onCoach(coaches[0].id)}
            />
            <ActionButton label="View my training plans" onPress={onTraining} />
            <Text>Live support is not connected in this build.</Text>
          </>
        ) : null}
        {title === 'Safety' ? (
          <>
            <Text>
              Choose a public training location and discuss your goals and
              equipment with your coach before meeting.
            </Text>
            <Text>
              Use conversation options to block a conversation on this device.
            </Text>
          </>
        ) : null}
        {title === 'Legal' ? (
          <Text>
            This development build uses sample listings. Published terms and
            privacy policy have not been configured. No purchase or booking can
            be completed in this build.
          </Text>
        ) : null}
        {[
          'Authentication',
          'Change Password',
          'Payment setup',
          'Certificate upload',
          'Video upload',
          'Call',
          'Attachment',
        ].includes(title) ? (
          <>
            <Text>
              {title} requires a connected service that is not available in this
              build.
            </Text>
            <Text>
              {title === 'Payment setup'
                ? 'No cards are stored and no payments are processed.'
                : title === 'Authentication'
                ? 'You can explore the app without creating an account.'
                : 'Your data has not been submitted.'}
            </Text>
            <ActionButton label="Back" onPress={onBack} />
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
