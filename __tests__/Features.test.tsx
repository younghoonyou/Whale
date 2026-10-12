import React from 'react';
import { Alert, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Renderer, { act } from 'react-test-renderer';
import { LocalDataProvider, LOCAL_DATA_KEY } from '../src/state/LocalData';
import { ActionScreen } from '../src/features/actions/screens/ActionScreen';
import { PersonalInformationScreen } from '../src/features/profile/screens/PersonalInformationScreen';
import { CoachDetailScreen } from '../src/features/coaches/screens/CoachDetailScreen';
import { FavoritesScreen } from '../src/features/favorites/screens/FavoritesScreen';
import { ChatScreen } from '../src/features/messaging/screens/ChatScreen';
import { TrainingScreen } from '../src/features/training/screens/TrainingScreen';
import { CreateLessonScreen } from '../src/features/training/screens/CreateLessonScreen';
import { RatingDialog } from '../src/features/training/components/RatingDialog';
import { CertificateSubmissionScreen } from '../src/features/coach-application/screens/CertificateSubmissionScreen';
import { CoachProfileSetupScreen } from '../src/features/coach-application/screens/CoachProfileSetupScreen';

jest.mock('../src/queries/lessons', () => ({
  useInfiniteLessons: () => ({
    data: { pages: [{ items: [] }] },
    isPending: false,
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: jest.fn(),
  }),
}));

let renderer: Renderer.ReactTestRenderer;
const noop = () => {};
async function render(child: React.ReactNode) {
  await act(async () => {
    renderer = Renderer.create(<LocalDataProvider>{child}</LocalDataProvider>);
  });
}
async function press(label: string) {
  const button = renderer.root
    .findAll(
      item =>
        typeof item.props.onPress === 'function' &&
        (item.props.accessibilityLabel === label ||
          item.findAll(child => child.props.children === label).length > 0),
    )
    .at(-1);
  expect(button).toBeDefined();
  await act(async () => {
    button!.props.onPress();
  });
}
async function field(label: string, value: string) {
  await act(async () => {
    renderer.root
      .findAllByType(TextInput)
      .find(item => item.props.accessibilityLabel === label)!
      .props.onChangeText(value);
  });
}
async function toggle(label: string, value: boolean) {
  await act(async () => {
    renderer.root
      .findByProps({ accessibilityLabel: label })
      .props.onValueChange(value);
  });
}
async function saved() {
  return JSON.parse((await AsyncStorage.getItem(LOCAL_DATA_KEY)) ?? '{}');
}
function screenText() {
  return renderer.root
    .findAll(node => typeof node.props?.children === 'string')
    .map(node => node.props.children)
    .join(' ');
}
beforeEach(async () => {
  await AsyncStorage.removeItem(LOCAL_DATA_KEY);
});
afterEach(async () => {
  await act(async () => {
    renderer?.unmount();
  });
  jest.restoreAllMocks();
});

it('submits or skips an optional post-lesson rating', async () => {
  const submit = jest.fn();
  const skip = jest.fn();
  await render(
    <RatingDialog
      coachName="Marcus Vance"
      lessonId="lesson-1"
      onSkip={skip}
      onSubmit={submit}
      visible
    />,
  );

  expect(
    renderer.root.findByProps({ accessibilityLabel: 'Submit rating' }).props
      .disabled,
  ).toBe(true);
  await press('4 stars');
  await field('Review comment', '  Great session!  ');
  await press('Submit rating');
  expect(submit).toHaveBeenCalledWith({
    lessonId: 'lesson-1',
    rating: 4,
    comment: 'Great session!',
  });

  await press('Skip rating');
  expect(skip).toHaveBeenCalledWith('lesson-1');
});

it('saves a location and restores it after remount', async () => {
  const back = jest.fn();
  const screen = (
    <ActionScreen
      title="Location"
      onBack={back}
      onCoach={noop}
      onSession={noop}
      onTraining={noop}
    />
  );
  await render(screen);
  await field('City or neighborhood', 'Vancouver, BC');
  await press('Save location');
  expect(back).toHaveBeenCalled();
  expect((await saved()).location).toBe('Vancouver, BC');
  await act(async () => {
    renderer.unmount();
  });
  await render(screen);
  expect(renderer.root.findByType(TextInput).props.value).toBe('Vancouver, BC');
});

it('rejects invalid personal details and persists the actual edits', async () => {
  const save = jest.fn();
  await render(
    <PersonalInformationScreen
      onBack={noop}
      onSave={save}
      onEditPhoto={noop}
    />,
  );
  await field('Full Name', 'Taylor Smith');
  await field('Email Address', 'invalid');
  await press('Save Changes');
  expect(save).not.toHaveBeenCalled();
  await field('Email Address', 'taylor@example.com');
  await press('Save Changes');
  expect((await saved()).personal.fullName).toBe('Taylor Smith');
  expect(save).toHaveBeenCalledTimes(1);
});

it('does not save cancelled profile edits', async () => {
  await render(
    <PersonalInformationScreen
      onBack={noop}
      onSave={noop}
      onEditPhoto={noop}
    />,
  );
  await field('Full Name', 'Unsaved');
  await press('Cancel');
  expect((await saved()).personal).toBeUndefined();
});

it('filters certificate issuers by sport and shows saved certificate details', async () => {
  const back = jest.fn();
  await AsyncStorage.setItem(
    LOCAL_DATA_KEY,
    JSON.stringify({ 'coach-sports': ['tennis', 'pickleball'] }),
  );
  await render(<CertificateSubmissionScreen onBack={back} />);

  await press('Sport: Fitness / Personal Training');
  await press('Sport option Tennis');
  expect(JSON.stringify(renderer.toJSON())).toContain('Tennis Canada / TPA');

  await press('Credential: Instructor');
  await press('Credential option Club Professional 1');
  await field('Credential number', 'TC-123456');
  await field('Name on credential', 'John Smith');
  await field('Issue date', '2025-05-10');
  await field('Expiration date (optional)', '2027-05-10');
  await press('Save certificate details');

  expect(JSON.stringify(renderer.toJSON())).toContain('Certificate Details');
  expect(JSON.stringify(renderer.toJSON())).toContain('SAVED DRAFT');
  const certificate = (await saved())['coach-certificates'][0];
  expect(certificate.sport).toBe('tennis');
  expect(certificate.issuer.id).toBe('tennis_canada_tpa');
  expect(certificate.credential.level).toBe('CP1');
  expect(certificate.verification).toEqual({
    status: 'not_submitted',
    method: null,
    verified_at: null,
  });

  await act(async () => {
    renderer.unmount();
  });
  await render(
    <CertificateSubmissionScreen initialSport="pickleball" onBack={back} />,
  );
  await field('Credential number', 'NCCP-654321');
  await field('Name on credential', 'John Smith');
  await field('Issue date', '2026-01-10');
  await press('Save certificate details');
  expect((await saved())['coach-certificates']).toHaveLength(2);

  await act(async () => {
    renderer.unmount();
  });
  await render(
    <CoachProfileSetupScreen
      onBack={back}
      onComplete={noop}
      onUploadCertificate={noop}
      onUploadVideo={noop}
    />,
  );
  expect(JSON.stringify(renderer.toJSON())).toContain('SAVED DRAFT');
  expect(JSON.stringify(renderer.toJSON())).toContain('Club Professional 1');
  expect(JSON.stringify(renderer.toJSON())).toContain(
    'NCCP Pickleball Level 1',
  );
  await field('Pickleball session fee', '55');
  await field('Pickleball training location', 'Central Park Courts');
  await press('90 min');
  await press('Court included. I will arrange the court.');
  expect((await saved())['coach-sport-offerings'].pickleball).toEqual({
    sessionDurationMinutes: 90,
    courtArrangement: 'coach_arranges',
    fee: '55',
    location: 'Central Park Courts',
  });
  await press('Go back');
  expect(back).toHaveBeenCalledTimes(1);
});

it('shares a selected coach favorite with the favorites page', async () => {
  await render(
    <CoachDetailScreen
      coachId="elena-rostova"
      onBack={noop}
      onBook={noop}
      onMessage={noop}
    />,
  );
  await press('Add Elena Rostova to favorites');
  await act(async () => {
    renderer.unmount();
  });
  await render(
    <FavoritesScreen
      onSelectTab={noop}
      onOpenCoach={noop}
      onSearch={noop}
      onNotifications={noop}
    />,
  );
  expect(JSON.stringify(renderer.toJSON())).toContain('Elena Rostova');
  expect((await saved()).favorites).toEqual(['elena-rostova']);
});

it('validates plans and shows saved plans in training without duplicate rescheduling', async () => {
  const training = jest.fn();
  await render(
    <ActionScreen
      title="Plan training"
      planTitle="Elena · 1 session"
      onBack={noop}
      onCoach={noop}
      onSession={noop}
      onTraining={training}
    />,
  );
  await field('Date and time (YYYY-MM-DD HH:mm)', 'bad date');
  await press('Save training plan');
  expect(training).not.toHaveBeenCalled();
  await field('Date and time (YYYY-MM-DD HH:mm)', '2099-10-12 10:00');
  await press('Save training plan');
  const plan = (await saved()).plans[0];
  await act(async () => {
    renderer.unmount();
  });
  await render(
    <ActionScreen
      title="Reschedule plan"
      planId={plan.id}
      onBack={noop}
      onCoach={noop}
      onSession={noop}
      onTraining={training}
    />,
  );
  await field('Date and time (YYYY-MM-DD HH:mm)', '2099-10-13 11:00');
  await press('Save training plan');
  expect((await saved()).plans).toHaveLength(1);
  await act(async () => {
    renderer.unmount();
  });
  await render(
    <TrainingScreen
      userRole="learner"
      onCreateLesson={noop}
      onSelectTab={noop}
      onSearch={noop}
      onNotifications={noop}
      onReschedule={noop}
      onMessage={noop}
      onScheduleNext={noop}
    />,
  );
  expect(screenText()).toContain('Tue, Oct 13');
  expect(screenText()).toContain('11:00 AM');
  await press('History');
  expect(screenText()).toContain('No training history');
});

it('persists conversation drafts separately and prevents drafts in blocked conversations', async () => {
  await render(
    <ChatScreen
      name="Elena Rostova"
      onBack={noop}
      onCall={noop}
      onMore={noop}
      onAddAttachment={noop}
    />,
  );
  await field('Message Elena Rostova', 'Focus on footwork');
  await press('Save message draft');
  expect((await saved())['messages:Elena Rostova'][0].text).toBe(
    'Focus on footwork',
  );
  await act(async () => {
    renderer.unmount();
  });
  await AsyncStorage.setItem(
    LOCAL_DATA_KEY,
    JSON.stringify({ ...(await saved()), blocked: ['Elena Rostova'] }),
  );
  await render(
    <ChatScreen
      name="Elena Rostova"
      onBack={noop}
      onCall={noop}
      onMore={noop}
      onAddAttachment={noop}
    />,
  );
  expect(
    renderer.root
      .findAllByProps({ accessibilityLabel: 'Save message draft' })
      .some(item => item.props.accessibilityState?.disabled === true),
  ).toBe(true);
});

it('deletes a plan only after confirmation', async () => {
  await AsyncStorage.setItem(
    LOCAL_DATA_KEY,
    JSON.stringify({
      plans: [
        { id: '1', title: 'Training', date: '2099-10-12 10:00', notes: '' },
      ],
    }),
  );
  const alert = jest.spyOn(Alert, 'alert');
  await render(
    <TrainingScreen
      userRole="learner"
      onCreateLesson={noop}
      onSelectTab={noop}
      onSearch={noop}
      onNotifications={noop}
      onReschedule={noop}
      onMessage={noop}
      onScheduleNext={noop}
    />,
  );
  await press('Delete plan');
  expect((await saved()).plans).toHaveLength(1);
  await act(async () => {
    alert.mock.calls[0][2]![1].onPress!();
  });
  expect((await saved()).plans).toHaveLength(0);
});

it('lets coaches create lessons from their coach-only training tab', async () => {
  const openCreateLesson = jest.fn();
  await render(
    <TrainingScreen
      userRole="learner"
      onCreateLesson={openCreateLesson}
      onSelectTab={noop}
      onSearch={noop}
      onNotifications={noop}
      onReschedule={noop}
      onMessage={noop}
      onScheduleNext={noop}
    />,
  );
  expect(screenText()).not.toContain('My Lessons');

  await act(async () => {
    renderer.unmount();
  });
  await render(
    <TrainingScreen
      userRole="coach"
      onCreateLesson={openCreateLesson}
      onSelectTab={noop}
      onSearch={noop}
      onNotifications={noop}
      onReschedule={noop}
      onMessage={noop}
      onScheduleNext={noop}
    />,
  );
  await press('My Lessons');
  await press('Create lesson');
  expect(openCreateLesson).toHaveBeenCalledTimes(1);

  await act(async () => {
    renderer.unmount();
  });
  const created = jest.fn();
  await render(<CreateLessonScreen onBack={noop} onCreated={created} />);
  await field('Date', '2099-10-12');
  await field('Start time', '10:00');
  await field('Training location', 'Central Park Courts');
  await field('Lesson price', '45.50');
  await press('Create lesson');

  expect(created).toHaveBeenCalledTimes(1);
  expect((await saved())['coach-lessons'][0]).toMatchObject({
    lessonType: 'individual',
    location: 'Central Park Courts',
    priceAmountMinor: 4550,
    currency: 'CAD',
    seatCapacity: null,
    state: 'pending_confirmation',
  });
});

it('searches the directory and opens the selected coach', async () => {
  const coach = jest.fn();
  await render(
    <ActionScreen
      title="Search"
      onBack={noop}
      onCoach={coach}
      onSession={noop}
      onTraining={noop}
    />,
  );
  await field('Search coaches and sessions', 'Elena');
  await act(async () => {
    await new Promise<void>(resolve => setTimeout(() => resolve(), 350));
  });
  expect(JSON.stringify(renderer.toJSON())).not.toContain('David Chen');
  await press('View Elena Rostova profile');
  expect(coach).toHaveBeenCalledWith('elena-rostova');
  await field('Search coaches and sessions', 'no such coach');
  await act(async () => {
    await new Promise<void>(resolve => setTimeout(() => resolve(), 350));
  });
  expect(JSON.stringify(renderer.toJSON())).toContain('No results found');
});

it('validates filter limits before saving', async () => {
  const back = jest.fn();
  await render(
    <ActionScreen
      title="Filters"
      onBack={back}
      onCoach={noop}
      onSession={noop}
      onTraining={noop}
    />,
  );
  await field('Maximum hourly rate', '-1');
  await press('Apply filters');
  expect(back).not.toHaveBeenCalled();
  await press('Tennis');
  await field('Maximum hourly rate', '50');
  await press('5 km');
  await toggle('Court fee included', true);
  await toggle('Show group sessions', false);
  await press('Apply filters');
  expect((await saved()).filters).toEqual({
    sport: 'Tennis',
    minRate: '0',
    maxRate: '50',
    maxDistance: '5',
    courtIncludedOnly: true,
    groupEnabled: false,
  });
});

it('reports persistence errors and retries saving without losing edits', async () => {
  await render(
    <ActionScreen
      title="Location"
      onBack={noop}
      onCoach={noop}
      onSession={noop}
      onTraining={noop}
    />,
  );
  jest
    .mocked(AsyncStorage.setItem)
    .mockRejectedValueOnce(new Error('Disk full'));
  await field('City or neighborhood', 'Richmond');
  await press('Save location');
  expect(JSON.stringify(renderer.toJSON())).toContain(
    'Changes could not be saved',
  );
  await press('Retry saving');
  expect((await saved()).location).toBe('Richmond');
});
