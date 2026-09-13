import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { useLocalState } from '../../../state/LocalData';
import { SelectableChip } from '../../../components/common/SelectableChip';
import { SegmentedControl } from '../../../components/common/SegmentedControl';
import { TaskHeader } from '../../../components/navigation/TaskHeader';
import { colors } from '../../../theme/tokens';

type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';
type TimePeriod = 'Morning' | 'Afternoon' | 'Evening';
type DayGroup = 'Weekdays' | 'Weekends';

interface TrainingPreferencesScreenProps {
  onBack: () => void;
  onSave: () => void;
}

const sports = [
  { label: 'Tennis', icon: 'tennis' },
  { label: 'Swimming', icon: 'swim' },
  { label: 'Golf', icon: 'golf' },
  { label: 'Running', icon: 'run' },
  { label: 'Weightlifting', icon: 'weight-lifter' },
] as const;

const levels: readonly SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
const periods: readonly TimePeriod[] = ['Morning', 'Afternoon', 'Evening'];
const dayGroups: readonly DayGroup[] = ['Weekdays', 'Weekends'];

export function TrainingPreferencesScreen({
  onBack,
  onSave,
}: TrainingPreferencesScreenProps) {
  const [saved, setSaved] = useLocalState('preferences', {
    sports: ['Tennis', 'Swimming'],
    levels: { Tennis: 'Intermediate', Swimming: 'Beginner' } as Record<
      string,
      SkillLevel
    >,
    availability: [
      'Weekdays-Afternoon',
      'Weekdays-Evening',
      'Weekends-Morning',
    ],
  });
  const [selectedSports, setSelectedSports] = useState(saved.sports);
  const [skillLevels, setSkillLevels] = useState(saved.levels);
  const [availability, setAvailability] = useState(
    () => new Set(saved.availability),
  );
  const [adding, setAdding] = useState(false);
  const [customSport, setCustomSport] = useState('');

  const toggleSport = (sport: string) => {
    setSelectedSports(current =>
      current.includes(sport)
        ? current.filter(item => item !== sport)
        : [...current, sport],
    );
    setSkillLevels(current => ({
      ...current,
      [sport]: current[sport] ?? 'Beginner',
    }));
  };

  const toggleAvailability = (day: DayGroup, period: TimePeriod) => {
    const key = `${day}-${period}`;
    setAvailability(current => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  return (
    <View className="flex-1 bg-background">
      <TaskHeader onBack={onBack} title="Whale" />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-8 px-5 py-6">
          <View className="gap-2">
            <Text
              accessibilityRole="header"
              className="text-2xl font-bold leading-8 text-text-brand"
            >
              Training Preferences
            </Text>
            <Text className="text-sm leading-5 text-text-muted">
              Customize your athletic journey to get the best coach matches.
            </Text>
          </View>

          <View className="gap-4">
            <SectionTitle>Your Sports</SectionTitle>
            {adding ? (
              <View className="gap-3">
                <TextInput
                  accessibilityLabel="Additional sport"
                  placeholder="Sport name"
                  value={customSport}
                  onChangeText={setCustomSport}
                />
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    const name = customSport.trim();
                    if (
                      name &&
                      !selectedSports.some(
                        sport => sport.toLowerCase() === name.toLowerCase(),
                      )
                    ) {
                      toggleSport(name);
                    }
                    setCustomSport('');
                    setAdding(false);
                  }}
                >
                  <Text>Add selected sport</Text>
                </Pressable>
              </View>
            ) : null}
            <View className="flex-row flex-wrap gap-2">
              {[
                ...sports,
                ...selectedSports
                  .filter(name => !sports.some(sport => sport.label === name))
                  .map(label => ({ label, icon: 'run' })),
              ].map(sport => (
                <SelectableChip
                  key={sport.label}
                  iconName={sport.icon}
                  isSelected={selectedSports.includes(sport.label)}
                  label={sport.label}
                  onPress={() => toggleSport(sport.label)}
                />
              ))}
              <Pressable
                accessibilityRole="button"
                className="min-h-[42px] flex-row items-center gap-2 rounded-full border border-dashed border-border-strong px-4"
                onPress={() => setAdding(current => !current)}
              >
                <MaterialCommunityIcons
                  color={colors.secondary}
                  name="plus"
                  size={17}
                />
                <Text className="text-sm font-medium text-secondary">
                  Add Sport
                </Text>
              </Pressable>
            </View>
          </View>

          <View className="gap-4">
            <View>
              <SectionTitle>Current Skill Levels</SectionTitle>
              <View className="mt-2 self-start rounded-full bg-divider px-2 py-1">
                <Text className="text-sm leading-5 text-text-muted">
                  For selected sports
                </Text>
              </View>
            </View>
            {selectedSports.map(sport => (
              <SkillCard
                key={sport}
                level={skillLevels[sport] ?? 'Beginner'}
                onChange={level =>
                  setSkillLevels(current => ({ ...current, [sport]: level }))
                }
                sport={sport}
              />
            ))}
          </View>

          <View className="gap-4">
            <SectionTitle>Preferred Training Times</SectionTitle>
            <View
              className="gap-3 rounded-xl border border-divider/50 bg-surface p-4"
              style={styles.card}
            >
              <View className="flex-row">
                <View className="w-[72px]" />
                {periods.map(period => (
                  <Text
                    key={period}
                    className="flex-1 text-center text-[11px] leading-4 text-text-muted"
                  >
                    {period}
                  </Text>
                ))}
              </View>
              {dayGroups.map(day => (
                <View key={day} className="flex-row items-center gap-2">
                  <Text className="w-16 text-xs leading-4 text-text-brand">
                    {day}
                  </Text>
                  {periods.map(period => {
                    const selected = availability.has(`${day}-${period}`);
                    return (
                      <Pressable
                        key={period}
                        accessibilityLabel={`${day} ${period}`}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: selected }}
                        className={[
                          'h-12 flex-1 items-center justify-center rounded-lg border',
                          selected
                            ? 'border-primary bg-primary'
                            : 'border-divider bg-background',
                        ].join(' ')}
                        onPress={() => toggleAvailability(day, period)}
                      >
                        <MaterialCommunityIcons
                          color={selected ? colors.surface : colors.divider}
                          name="check-circle-outline"
                          size={18}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              ))}
              <View className="flex-row items-center justify-center gap-1 pt-1">
                <MaterialCommunityIcons
                  color={colors.textMuted}
                  name="information-outline"
                  size={14}
                />
                <Text className="text-[10px] leading-[15px] text-text-muted">
                  Coaches will use this to suggest schedule slots.
                </Text>
              </View>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            className="min-h-[52px] items-center justify-center rounded-xl bg-primary px-8"
            onPress={() => {
              setSaved({
                sports: selectedSports,
                levels: skillLevels,
                availability: [...availability],
              });
              onSave();
            }}
          >
            <Text className="text-sm font-medium leading-5 text-white">
              Save Preferences
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function SkillCard({
  sport,
  level,
  onChange,
}: {
  sport: string;
  level: SkillLevel;
  onChange: (level: SkillLevel) => void;
}) {
  const icon = sport === 'Swimming' ? 'swim' : 'tennis';

  return (
    <View
      className="overflow-hidden rounded-xl border border-divider/50 bg-surface"
      style={styles.card}
    >
      <View className="absolute bottom-0 left-0 top-0 w-1 bg-primary" />
      <View className="gap-3 p-5 pl-7">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-divider">
            <MaterialCommunityIcons
              color={colors.primary}
              name={icon}
              size={22}
            />
          </View>
          <View>
            <Text className="text-sm font-bold leading-5 text-text-brand">
              {sport}
            </Text>
            <Text className="text-xs leading-4 text-text-muted">{level}</Text>
          </View>
        </View>
        <SegmentedControl
          onChange={onChange}
          options={levels}
          variant="surface"
          value={level}
        />
      </View>
    </View>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <Text
      accessibilityRole="header"
      className="text-xl font-semibold leading-7 text-text-brand"
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
});
