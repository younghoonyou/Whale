import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { useLocalState } from '../../../state/LocalData';
import { FormField } from '../../../components/common/FormField';
import { SegmentedControl } from '../../../components/common/SegmentedControl';
import { SelectableChip } from '../../../components/common/SelectableChip';
import { TaskHeader } from '../../../components/navigation/TaskHeader';
import { OnboardingButton } from '../../onboarding/components/OnboardingButton';
import { colors } from '../../../theme/tokens';
import {
  SPORT_CERTIFICATIONS,
  emptyCertification,
  type CoachCertification,
  type CoachSportId,
} from '../certifications';
import { UploadRequirementRow } from '../components/UploadRequirementRow';
import {
  defaultSportOfferings,
  durationLabelToMinutes,
  sessionDurationOptions,
  type CourtArrangement,
  type SessionDurationMinutes,
  type SportOffering,
  type SportOfferings,
} from '../offerings';

interface CoachProfileSetupScreenProps {
  onBack: () => void;
  onComplete: () => void;
  onUploadCertificate: (sport: CoachSportId) => void;
  onUploadVideo: () => void;
}

export function CoachProfileSetupScreen({
  onBack,
  onComplete,
  onUploadCertificate,
  onUploadVideo: _onUploadVideo,
}: CoachProfileSetupScreenProps) {
  const [legacySessionFee] = useLocalState('coach-fee', '');
  const [legacyLocation] = useLocalState('coach-location', '');
  const [selectedSports, setSelectedSports] = useLocalState<CoachSportId[]>(
    'coach-sports',
    ['fitness'],
  );
  const [offerings, setOfferings] = useLocalState<SportOfferings>(
    'coach-sport-offerings',
    {
      fitness: {
        ...defaultSportOfferings.fitness,
        fee: legacySessionFee,
        location: legacyLocation,
      },
      tennis: {
        ...defaultSportOfferings.tennis,
        fee: legacySessionFee,
        location: legacyLocation,
      },
      pickleball: {
        ...defaultSportOfferings.pickleball,
        fee: legacySessionFee,
        location: legacyLocation,
      },
    },
  );
  const [certificates] = useLocalState<CoachCertification[]>(
    'coach-certificates',
    [],
  );
  const [legacyCertificate] = useLocalState<CoachCertification | null>(
    'coach-certificate',
    emptyCertification,
  );
  const savedCertificates = certificates.length
    ? certificates
    : legacyCertificate
    ? [legacyCertificate]
    : [];

  const toggleSport = (sport: CoachSportId) => {
    setSelectedSports(current =>
      current.includes(sport)
        ? current.filter(item => item !== sport)
        : [...current, sport],
    );
  };

  const updateDuration = (
    sport: CoachSportId,
    duration: SessionDurationMinutes,
  ) => {
    setOfferings(current => ({
      ...current,
      [sport]: {
        ...(current[sport] ?? defaultSportOfferings[sport]),
        sessionDurationMinutes: duration,
      },
    }));
  };

  const updateCourtArrangement = (
    sport: CoachSportId,
    courtArrangement: CourtArrangement,
  ) => {
    setOfferings(current => ({
      ...current,
      [sport]: {
        ...(current[sport] ?? defaultSportOfferings[sport]),
        courtArrangement,
      },
    }));
  };

  const updateOfferingField = (
    sport: CoachSportId,
    field: 'fee' | 'location',
    value: string,
  ) => {
    setOfferings(current => ({
      ...current,
      [sport]: {
        ...(current[sport] ?? defaultSportOfferings[sport]),
        [field]: value,
      },
    }));
  };

  return (
    <View className="flex-1 bg-background">
      <TaskHeader onBack={onBack} title="Whale" />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center px-5 pb-10 pt-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-6">
          <View className="gap-2">
            <Text
              accessibilityRole="header"
              className="text-2xl font-bold leading-8 tracking-[-0.24px] text-text-brand"
            >
              Setup Profile
            </Text>
            <Text className="text-base leading-6 text-text-muted">
              Add your qualifications and training details.
            </Text>
          </View>

          <View className="gap-4">
            <View>
              <Text className="text-xl font-semibold leading-7 text-text-brand">
                Sports you coach
              </Text>
              <Text className="mt-1 text-sm leading-5 text-text-secondary">
                Configure training details and credentials for each sport.
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {SPORT_CERTIFICATIONS.map(sport => (
                <SelectableChip
                  key={sport.id}
                  iconName={
                    sport.id === 'fitness'
                      ? 'dumbbell'
                      : sport.id === 'tennis'
                      ? 'tennis-ball'
                      : 'racquetball'
                  }
                  isSelected={selectedSports.includes(sport.id)}
                  label={sport.label}
                  onPress={() => toggleSport(sport.id)}
                />
              ))}
            </View>
            {!selectedSports.length ? (
              <Text accessibilityRole="alert" className="text-sm text-alert">
                Choose at least one sport to continue.
              </Text>
            ) : null}
          </View>

          {SPORT_CERTIFICATIONS.filter(sport =>
            selectedSports.includes(sport.id),
          ).map(sport => {
            const storedOffering = offerings[sport.id] as
              | Partial<SportOffering>
              | undefined;
            const offering = {
              ...defaultSportOfferings[sport.id],
              ...storedOffering,
              fee: storedOffering?.fee ?? legacySessionFee,
              location: storedOffering?.location ?? legacyLocation,
            };
            const certificate = savedCertificates.find(
              item => item.sport === sport.id,
            );
            const durationLabel =
              `${offering.sessionDurationMinutes} min` as (typeof sessionDurationOptions)[number];

            return (
              <View
                key={sport.id}
                className="gap-6 rounded-lg border border-border bg-surface p-5"
                style={styles.card}
              >
                <View className="flex-row items-center gap-3">
                  <View className="h-11 w-11 items-center justify-center rounded-md bg-primary-soft">
                    <MaterialCommunityIcons
                      color={colors.primary}
                      name={
                        sport.id === 'fitness'
                          ? 'dumbbell'
                          : sport.id === 'tennis'
                          ? 'tennis-ball'
                          : 'racquetball'
                      }
                      size={21}
                    />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text className="text-lg font-bold text-text-brand">
                      {sport.label}
                    </Text>
                    <Text className="text-xs text-text-secondary">
                      Sport-specific setup
                    </Text>
                  </View>
                </View>

                <View className="gap-3">
                  <Text className="text-sm font-semibold text-text-primary">
                    Session duration
                  </Text>
                  <SegmentedControl
                    onChange={label =>
                      updateDuration(sport.id, durationLabelToMinutes(label))
                    }
                    options={sessionDurationOptions}
                    value={durationLabel}
                  />
                </View>

                <FormField
                  keyboardType="decimal-pad"
                  label={`${sport.label} session fee`}
                  onChangeText={value =>
                    updateOfferingField(sport.id, 'fee', value)
                  }
                  placeholder="0.00"
                  prefix="$"
                  value={offering.fee}
                />

                <FormField
                  iconName="map-marker-outline"
                  label={`${sport.label} training location`}
                  onChangeText={value =>
                    updateOfferingField(sport.id, 'location', value)
                  }
                  placeholder="e.g. Central Park Tennis Courts"
                  value={offering.location}
                />

                <View className="gap-3">
                  <Text className="text-sm font-semibold text-text-primary">
                    Location arrangement
                  </Text>
                  <CourtOption
                    description="I will arrange the court."
                    isSelected={offering.courtArrangement === 'coach_arranges'}
                    label="Court included"
                    onPress={() =>
                      updateCourtArrangement(sport.id, 'coach_arranges')
                    }
                  />
                  <CourtOption
                    description="Learner is responsible for the court."
                    isSelected={
                      offering.courtArrangement === 'learner_provides'
                    }
                    label="Learner provides court"
                    onPress={() =>
                      updateCourtArrangement(sport.id, 'learner_provides')
                    }
                  />
                </View>

                <View className="gap-3">
                  <Text className="text-sm font-semibold text-text-primary">
                    Qualification
                  </Text>
                  <UploadRequirementRow
                    detail={
                      certificate
                        ? `${certificate.issuer.name} · ${certificate.credential.credential_number}`
                        : `Add an accepted ${sport.label.toLowerCase()} credential`
                    }
                    iconName={
                      certificate
                        ? 'file-document-check-outline'
                        : 'file-document-outline'
                    }
                    onPress={() => onUploadCertificate(sport.id)}
                    statusLabel={certificate ? 'SAVED DRAFT' : 'REQUIRED'}
                    title={
                      certificate
                        ? certificate.credential.name
                        : 'Set up certificate'
                    }
                  />
                </View>
              </View>
            );
          })}

          <OnboardingButton
            disabled={!selectedSports.length}
            label="Save draft and explore"
            onPress={onComplete}
          />
        </View>
      </ScrollView>
    </View>
  );
}

function CourtOption({
  label,
  description,
  isSelected,
  onPress,
}: {
  label: string;
  description: string;
  isSelected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={`${label}. ${description}`}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      className={[
        'min-h-[68px] flex-row items-center gap-3 rounded-md border p-3',
        isSelected
          ? 'border-primary bg-primary-soft'
          : 'border-border bg-background',
      ].join(' ')}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.78 : 1 })}
    >
      <View
        className={[
          'h-5 w-5 items-center justify-center rounded-full border',
          isSelected ? 'border-primary bg-primary' : 'border-border-strong',
        ].join(' ')}
      >
        {isSelected ? <View className="h-2 w-2 rounded-full bg-white" /> : null}
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-sm font-semibold text-text-primary">{label}</Text>
        <Text className="mt-0.5 text-xs leading-4 text-text-secondary">
          {description}
        </Text>
      </View>
    </Pressable>
  );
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
