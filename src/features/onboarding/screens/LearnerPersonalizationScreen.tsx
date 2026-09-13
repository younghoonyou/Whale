import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useLocalState } from '../../../state/LocalData';
import { FormField } from '../../../components/common/FormField';
import { SegmentedControl } from '../../../components/common/SegmentedControl';
import { SelectableChip } from '../../../components/common/SelectableChip';
import { colors } from '../../../theme/tokens';
import { OnboardingButton } from '../components/OnboardingButton';

type Sport = 'Fitness' | 'Tennis' | 'Pickleball';
type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

const sports: ReadonlyArray<{ label: Sport; icon: string }> = [
  { label: 'Fitness', icon: 'dumbbell' },
  { label: 'Tennis', icon: 'tennis-ball' },
  { label: 'Pickleball', icon: 'racquetball' },
];

const skillLevels = ['Beginner', 'Intermediate', 'Advanced'] as const;

interface LearnerPersonalizationScreenProps {
  onComplete: () => void;
}

export function LearnerPersonalizationScreen({
  onComplete,
}: LearnerPersonalizationScreenProps) {
  const [selectedSports, setSelectedSports] = useState<Sport[]>(['Fitness']);
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('Beginner');
  const [objective, setObjective] = useState('');
  const [location, setLocation] = useLocalState('location', '');
  const [, setPreferences] = useLocalState('preferences', {
    sports: [] as string[],
    levels: {} as Record<string, SkillLevel>,
    availability: [] as string[],
  });
  const [, setGoal] = useLocalState('objective', '');
  const complete = () => {
    setPreferences({
      sports: selectedSports,
      levels: Object.fromEntries(
        selectedSports.map(sport => [sport, skillLevel]),
      ),
      availability: [],
    });
    setGoal(objective);
    onComplete();
  };

  const toggleSport = (sport: Sport) => {
    setSelectedSports(current =>
      current.includes(sport)
        ? current.filter(item => item !== sport)
        : [...current, sport],
    );
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="items-center px-5 pb-10 pt-16"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full max-w-content gap-6">
        <View className="gap-2 pb-4">
          <Text
            accessibilityRole="header"
            className="text-[32px] font-bold leading-10 tracking-[-0.64px] text-text-primary"
          >
            Personalize Your Path
          </Text>
          <Text className="text-base leading-6 text-text-muted">
            Let&apos;s tailor your experience. Select your interests and goals
            to connect with the perfect coach.
          </Text>
        </View>

        <View
          className="gap-8 rounded-xl border border-icon-surface bg-surface p-6"
          style={styles.card}
        >
          <View>
            <Text className="mb-3 text-xl font-semibold leading-7 text-text-primary">
              Select Your Sports
            </Text>
            <View className="flex-row gap-3">
              {sports.map(sport => (
                <SelectableChip
                  key={sport.label}
                  className="flex-1"
                  iconName={sport.icon}
                  isSelected={selectedSports.includes(sport.label)}
                  label={sport.label}
                  onPress={() => toggleSport(sport.label)}
                />
              ))}
            </View>
          </View>

          <Separator />

          <View>
            <Text className="mb-3 text-xl font-semibold leading-7 text-text-primary">
              Current Skill Level
            </Text>
            <SegmentedControl
              onChange={setSkillLevel}
              options={skillLevels}
              value={skillLevel}
            />
          </View>

          <Separator />

          <FormField
            label="What would you like to improve?"
            multiline
            onChangeText={setObjective}
            placeholder="e.g., I want to have a powerful serve and improve my footwork on the court."
            value={objective}
          />

          <Separator />

          <FormField
            iconName="map-marker-outline"
            label="Preferred Training Location"
            onChangeText={setLocation}
            onSubmitEditing={complete}
            placeholder="City, Neighborhood, or Zip Code"
            returnKeyType="done"
            value={location}
          />
        </View>
        <OnboardingButton label="Finish Setup" onPress={complete} />
      </View>
    </ScrollView>
  );
}

function Separator() {
  return <View className="h-px bg-divider" />;
}

const styles = StyleSheet.create({
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
});
