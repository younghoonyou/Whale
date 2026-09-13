import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { SegmentedControl } from '../../../components/common/SegmentedControl';
import {
  LearnerTabBar,
  type LearnerTab,
} from '../../../components/navigation/LearnerTabBar';
import { TopAppBar } from '../../../components/navigation/TopAppBar';
import { ActionButton, type Plan } from '../../actions/screens/ActionScreen';
import { useLocalState } from '../../../state/LocalData';

interface TrainingScreenProps {
  onSelectTab: (tab: LearnerTab) => void;
  onSearch: () => void;
  onNotifications: () => void;
  onReschedule: (id: string) => void;
  onMessage: () => void;
  onScheduleNext: () => void;
}
export function TrainingScreen({
  onSelectTab,
  onSearch,
  onNotifications,
  onReschedule,
  onScheduleNext,
}: TrainingScreenProps) {
  const [section, setSection] = useState<'Upcoming' | 'History'>('Upcoming');
  const [plans, setPlans] = useLocalState<Plan[]>('plans', []);
  const visible = plans
    .filter(
      plan =>
        new Date(plan.date.replace(' ', 'T')) >= new Date() ===
        (section === 'Upcoming'),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <View className="flex-1 bg-background">
      <TopAppBar
        title="Training"
        onSearch={onSearch}
        onNotifications={onNotifications}
      />
      <ScrollView contentContainerClassName="gap-5 p-5">
        <SegmentedControl
          options={['Upcoming', 'History'] as const}
          value={section}
          onChange={setSection}
        />
        <Text>
          Personal training plans · saved on this device, not confirmed bookings
        </Text>
        {!visible.length ? (
          <Text>
            {section === 'Upcoming'
              ? 'No upcoming plans yet.'
              : 'No past plans yet.'}
          </Text>
        ) : (
          visible.map(plan => (
            <View key={plan.id} className="gap-3 rounded-xl bg-surface p-4">
              <Text className="text-xl">{plan.title}</Text>
              <Text>{plan.date}</Text>
              <Text>{plan.notes}</Text>
              <ActionButton
                label="Reschedule plan"
                onPress={() => onReschedule(plan.id)}
              />
              <ActionButton
                label="Delete plan"
                onPress={() =>
                  Alert.alert('Delete plan?', plan.title, [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () =>
                        setPlans(current =>
                          current.filter(item => item.id !== plan.id),
                        ),
                    },
                  ])
                }
              />
            </View>
          ))
        )}
        <ActionButton label="Schedule next session" onPress={onScheduleNext} />
        {section === 'Upcoming' ? (
          <ActionButton
            label="View History"
            onPress={() => setSection('History')}
          />
        ) : null}
      </ScrollView>
      <LearnerTabBar activeTab="training" onSelectTab={onSelectTab} />
    </View>
  );
}
