import { mockBlockedUsers } from '../../profile/screens/BlockedUsersScreen';
import { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { TaskHeader } from '../../../components/navigation/TaskHeader';
import { useLocalState } from '../../../state/LocalData';
import { coaches, groupSessions } from '../../../state/catalog';

export type Plan = { id: string; title: string; date: string; notes: string };
export function ActionButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      className="rounded-xl bg-primary p-4"
      style={{ opacity: disabled ? 0.4 : 1 }}
      onPress={onPress}
    >
      <Text className="text-white">{label}</Text>
    </Pressable>
  );
}
function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View className="gap-2">
      <Text>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        className="rounded-lg border border-border-light p-4 text-text-primary"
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
  const [filters, setFilters] = useLocalState('filters', {
    rate: '100',
    distance: '25',
  });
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
  const [rate, setRate] = useState(filters.rate);
  const [distance, setDistance] = useState(filters.distance);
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
  const query = value.trim().toLowerCase();
  const visibleCoaches = coaches.filter(coach =>
    `${coach.name} ${coach.description} tennis`.toLowerCase().includes(query),
  );
  const visibleSessions = groupSessions.filter(session =>
    `${session.title} ${session.coachName}`.toLowerCase().includes(query),
  );
  return (
    <View className="flex-1 bg-background">
      <TaskHeader title={title} onBack={onBack} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-5 p-5"
      >
        {error ? <Text accessibilityRole="alert">{error}</Text> : null}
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
          <>
            <Field
              label="Maximum hourly rate"
              value={rate}
              onChange={setRate}
            />
            <Field
              label="Maximum distance (km)"
              value={distance}
              onChange={setDistance}
            />
            <ActionButton
              label="Apply filters"
              onPress={() => {
                if (
                  !rate.trim() ||
                  !distance.trim() ||
                  !Number.isFinite(Number(rate)) ||
                  !Number.isFinite(Number(distance)) ||
                  Number(rate) < 0 ||
                  Number(distance) < 0
                ) {
                  setError('Enter valid nonnegative limits.');
                  return;
                }
                setFilters({ rate, distance });
                onBack();
              }}
            />
            <ActionButton
              label="Reset filters"
              onPress={() => {
                setRate('100');
                setDistance('25');
              }}
            />
          </>
        ) : null}
        {isDirectory ? (
          <>
            <Field
              label="Search coaches and sessions"
              value={value}
              onChange={setValue}
            />
            <Text>Sample directory</Text>
            {title !== 'All group sessions'
              ? visibleCoaches.map(coach => (
                  <ActionButton
                    key={coach.id}
                    label={`${coach.name} · $${coach.hourlyRate}/hr`}
                    onPress={() => onCoach(coach.id)}
                  />
                ))
              : null}
            {title !== 'All coaches'
              ? visibleSessions.map(session => (
                  <ActionButton
                    key={session.id}
                    label={`${session.title} · ${session.schedule}`}
                    onPress={() => onSession(session.id)}
                  />
                ))
              : null}
            {!(title === 'All group sessions'
              ? visibleSessions.length
              : title === 'All coaches'
              ? visibleCoaches.length
              : visibleCoaches.length + visibleSessions.length) ? (
              <Text>No results. Try another name or sport.</Text>
            ) : null}
          </>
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
