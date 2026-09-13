import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useLocalState } from '../../../state/LocalData';
import { FormField } from '../../../components/common/FormField';
import { OnboardingButton } from '../../onboarding/components/OnboardingButton';
import { colors } from '../../../theme/tokens';
import { UploadRequirementRow } from '../components/UploadRequirementRow';

interface CoachProfileSetupScreenProps {
  onComplete: () => void;
  onUploadCertificate: () => void;
  onUploadVideo: () => void;
}

export function CoachProfileSetupScreen({
  onComplete,
  onUploadCertificate,
  onUploadVideo,
}: CoachProfileSetupScreenProps) {
  const [sessionFee, setSessionFee] = useLocalState('coach-fee', '');
  const [location, setLocation] = useLocalState('coach-location', '');

  return (
    <ScrollView
      className="flex-1 bg-background"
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
            Draft profile · coach verification is not available yet
          </Text>
        </View>

        <View className="gap-4">
          <Text className="text-xl font-semibold leading-7 text-text-brand">
            Qualifications
          </Text>
          <View className="gap-2">
            <UploadRequirementRow
              disabled
              detail="File uploads are not connected"
              iconName="file-document-outline"
              onPress={onUploadCertificate}
              title="Submit Certificate"
            />
            <UploadRequirementRow
              disabled
              detail="Video uploads are not connected"
              iconName="video-outline"
              onPress={onUploadVideo}
              title="Upload Playing Video"
            />
          </View>
        </View>

        <View className="gap-6 rounded-xl bg-surface p-5" style={styles.card}>
          <Text className="text-xl font-semibold leading-7 text-text-brand">
            Training Logistics
          </Text>
          <FormField
            keyboardType="decimal-pad"
            label="Fee per session"
            onChangeText={setSessionFee}
            placeholder="0.00"
            prefix="$"
            value={sessionFee}
          />
          <FormField
            iconName="map-marker-outline"
            label="Training Location/Region"
            onChangeText={setLocation}
            placeholder="e.g. Downtown Court, LA"
            value={location}
          />
        </View>
        <OnboardingButton label="Save draft and explore" onPress={onComplete} />
      </View>
    </ScrollView>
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
