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
async function saved() {
  return JSON.parse((await AsyncStorage.getItem(LOCAL_DATA_KEY)) ?? '{}');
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
      onSelectTab={noop}
      onSearch={noop}
      onNotifications={noop}
      onReschedule={noop}
      onMessage={noop}
      onScheduleNext={noop}
    />,
  );
  expect(JSON.stringify(renderer.toJSON())).toContain('2099-10-13 11:00');
  await press('View History');
  expect(JSON.stringify(renderer.toJSON())).toContain('No past plans yet.');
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
  expect(JSON.stringify(renderer.toJSON())).not.toContain('David Chen');
  await press('Elena Rostova · $45/hr');
  expect(coach).toHaveBeenCalledWith('elena-rostova');
  await field('Search coaches and sessions', 'no such coach');
  expect(JSON.stringify(renderer.toJSON())).toContain('No results.');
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
  await field('Maximum hourly rate', '50');
  await field('Maximum distance (km)', '5');
  await press('Apply filters');
  expect((await saved()).filters).toEqual({ rate: '50', distance: '5' });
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
