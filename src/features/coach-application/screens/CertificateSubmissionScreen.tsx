import { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { FormField } from '../../../components/common/FormField';
import { TaskHeader } from '../../../components/navigation/TaskHeader';
import { useLocalState } from '../../../state/LocalData';
import { colors } from '../../../theme/tokens';
import {
  SPORT_CERTIFICATIONS,
  emptyCertification,
  getSportCertification,
  type CoachCertification,
  type CoachSportId,
} from '../certifications';

interface CertificateSubmissionScreenProps {
  onBack: () => void;
  initialSport?: CoachSportId;
}

export function CertificateSubmissionScreen({
  onBack,
  initialSport,
}: CertificateSubmissionScreenProps) {
  const [certificates, setCertificates] = useLocalState<CoachCertification[]>(
    'coach-certificates',
    [],
  );
  const [legacyCertificate] = useLocalState<CoachCertification | null>(
    'coach-certificate',
    emptyCertification,
  );
  const storedCertificates = certificates.length
    ? certificates
    : legacyCertificate
    ? [legacyCertificate]
    : [];
  const initialCertificate =
    (initialSport
      ? storedCertificates.find(item => item.sport === initialSport)
      : storedCertificates[0]) ?? null;
  const [activeCertificateId, setActiveCertificateId] = useState<string | null>(
    initialCertificate?.id ?? null,
  );
  const certificate =
    storedCertificates.find(item => item.id === activeCertificateId) ??
    initialCertificate;
  const [personal] = useLocalState('personal', { fullName: '' });
  const [isEditing, setIsEditing] = useState(!certificate);
  const [sport, setSport] = useState<CoachSportId>(
    certificate?.sport ?? initialSport ?? 'fitness',
  );
  const initialSportOption = getSportCertification(sport);
  const [issuerId, setIssuerId] = useState(
    certificate?.issuer.id ?? initialSportOption.issuers[0].issuer.id,
  );
  const initialIssuer =
    initialSportOption.issuers.find(option => option.issuer.id === issuerId) ??
    initialSportOption.issuers[0];
  const [credentialName, setCredentialName] = useState(
    certificate?.credential.name ?? initialIssuer.credentials[0].name,
  );
  const [credentialNumber, setCredentialNumber] = useState(
    certificate?.credential.credential_number ?? '',
  );
  const [holderName, setHolderName] = useState(
    certificate?.holder.name ?? personal.fullName,
  );
  const [issuedAt, setIssuedAt] = useState(
    certificate?.credential.issued_at ?? '',
  );
  const [expiresAt, setExpiresAt] = useState(
    certificate?.credential.expires_at ?? '',
  );
  const [error, setError] = useState('');

  const sportOption = useMemo(() => getSportCertification(sport), [sport]);
  const issuerOption =
    sportOption.issuers.find(option => option.issuer.id === issuerId) ??
    sportOption.issuers[0];
  const credentialOption =
    issuerOption.credentials.find(option => option.name === credentialName) ??
    issuerOption.credentials[0];

  const selectSport = (nextSport: CoachSportId) => {
    const nextSportOption = getSportCertification(nextSport);
    const nextIssuer = nextSportOption.issuers[0];
    setSport(nextSport);
    setIssuerId(nextIssuer.issuer.id);
    setCredentialName(nextIssuer.credentials[0].name);
    setError('');
  };

  const selectIssuer = (nextIssuerId: string) => {
    const nextIssuer = sportOption.issuers.find(
      option => option.issuer.id === nextIssuerId,
    );
    if (!nextIssuer) {
      return;
    }
    setIssuerId(nextIssuerId);
    setCredentialName(nextIssuer.credentials[0].name);
    setError('');
  };

  const save = () => {
    const normalizedNumber = credentialNumber.trim();
    const normalizedHolder = holderName.trim();
    if (!normalizedNumber || !normalizedHolder || !issuedAt.trim()) {
      setError(
        'Enter the credential number, certificate holder name, and issue date.',
      );
      return;
    }
    if (!isIsoDate(issuedAt)) {
      setError('Enter the issue date as YYYY-MM-DD.');
      return;
    }
    if (expiresAt && !isIsoDate(expiresAt)) {
      setError('Enter the expiration date as YYYY-MM-DD.');
      return;
    }
    if (expiresAt && expiresAt <= issuedAt) {
      setError('Expiration date must be after the issue date.');
      return;
    }

    const certificateId = certificate?.id ?? `certificate-${Date.now()}`;
    const nextCertificate: CoachCertification = {
      id: certificateId,
      sport,
      issuer: issuerOption.issuer,
      credential: {
        name: credentialOption.name,
        type: 'coaching_certification',
        level: credentialOption.level,
        credential_number: normalizedNumber,
        issued_at: issuedAt,
        expires_at: expiresAt || null,
      },
      holder: {
        user_id: certificate?.holder.user_id ?? null,
        name: normalizedHolder,
      },
      evidence: certificate?.evidence ?? {
        file_id: null,
        file_name: null,
      },
      submission: {
        status: 'saved_locally',
        saved_at: new Date().toISOString(),
      },
      verification: {
        status: 'not_submitted',
        method: null,
        verified_at: null,
      },
    };
    setCertificates(current => [
      ...current.filter(
        item => item.id !== certificateId && item.sport !== sport,
      ),
      nextCertificate,
    ]);
    setActiveCertificateId(certificateId);
    setError('');
    setIsEditing(false);
  };

  if (certificate && !isEditing) {
    const submittedSport = getSportCertification(certificate.sport);
    const submittedIssuer = submittedSport.issuers.find(
      option => option.issuer.id === certificate.issuer.id,
    );
    return (
      <View className="flex-1 bg-background">
        <TaskHeader onBack={onBack} title="Certificate Details" />
        <ScrollView
          contentContainerClassName="items-center px-5 pb-10 pt-6"
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full max-w-content gap-5">
            <View className="items-start gap-3 rounded-xl border border-border-light bg-surface p-5">
              <View className="rounded-full bg-icon-surface px-3 py-1.5">
                <Text className="text-xs font-bold text-text-muted">
                  SAVED DRAFT
                </Text>
              </View>
              <Text className="text-xl font-semibold text-text-brand">
                {certificate.credential.name}
              </Text>
              <Text className="text-sm leading-5 text-text-muted">
                Saved on this device. It has not been uploaded or reviewed by
                Whale.
              </Text>
            </View>

            <View className="rounded-xl bg-surface p-5">
              <DetailRow label="Sport" value={submittedSport.label} />
              <DetailRow label="Issuer" value={certificate.issuer.name} />
              <DetailRow
                label="Credential"
                value={certificate.credential.name}
              />
              <DetailRow
                label="Level"
                value={certificate.credential.level ?? 'Not applicable'}
              />
              <DetailRow
                label="Credential number"
                value={certificate.credential.credential_number}
              />
              <DetailRow
                label="Certificate holder"
                value={certificate.holder.name}
              />
              <DetailRow
                label="Issued"
                value={certificate.credential.issued_at}
              />
              <DetailRow
                label="Expires"
                value={certificate.credential.expires_at ?? 'No expiration'}
              />
              <DetailRow label="Country" value={certificate.issuer.country} />
              <DetailRow label="Verification status" value="Not submitted" />
              <DetailRow
                label="Planned verification"
                value={submittedIssuer?.verificationLabel ?? 'Issuer registry'}
                isLast
              />
            </View>

            <Notice />
            <PrimaryButton
              label="Edit certificate details"
              onPress={() => setIsEditing(true)}
            />
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <TaskHeader onBack={onBack} title="Submit Certificate" />
      <ScrollView
        contentContainerClassName="items-center px-5 pb-10 pt-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-5">
          <View className="gap-2">
            <Text
              accessibilityRole="header"
              className="text-2xl font-bold text-text-brand"
            >
              Coaching credential
            </Text>
            <Text className="text-sm leading-5 text-text-muted">
              Choose a sport first. Available issuers and credentials will
              update automatically.
            </Text>
          </View>

          <View className="gap-5 rounded-xl bg-surface p-5">
            <Dropdown
              label="Sport"
              onChange={value => selectSport(value as CoachSportId)}
              options={SPORT_CERTIFICATIONS.map(option => ({
                label: option.label,
                value: option.id,
              }))}
              value={sport}
            />
            <Dropdown
              label="Issuer"
              onChange={selectIssuer}
              options={sportOption.issuers.map(option => ({
                label: option.issuer.name,
                value: option.issuer.id,
              }))}
              value={issuerOption.issuer.id}
            />
            <Dropdown
              label="Credential"
              onChange={setCredentialName}
              options={issuerOption.credentials.map(option => ({
                label: option.name,
                value: option.name,
              }))}
              value={credentialOption.name}
            />
            <View className="rounded-lg bg-subtle p-3">
              <Text className="text-xs font-medium text-text-muted">
                Verification source
              </Text>
              <Text className="mt-1 text-sm text-text-primary">
                {issuerOption.verificationLabel}
              </Text>
            </View>
            <FormField
              label="Credential number"
              onChangeText={setCredentialNumber}
              placeholder="e.g. TC-123456"
              value={credentialNumber}
            />
            <FormField
              label="Name on credential"
              onChangeText={setHolderName}
              placeholder="Full name shown on certificate"
              value={holderName}
            />
            <FormField
              label="Issue date"
              onChangeText={setIssuedAt}
              placeholder="YYYY-MM-DD"
              value={issuedAt}
            />
            <FormField
              label="Expiration date (optional)"
              onChangeText={setExpiresAt}
              placeholder="YYYY-MM-DD"
              value={expiresAt}
            />
          </View>

          {error ? (
            <Text accessibilityRole="alert" className="text-sm text-alert">
              {error}
            </Text>
          ) : null}
          <Notice />
          <PrimaryButton label="Save certificate details" onPress={save} />
        </View>
      </ScrollView>
    </View>
  );
}

function Dropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: ReadonlyArray<{ label: string; value: string }>;
  onChange: (value: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const animation = useRef(new Animated.Value(0)).current;
  const selected = options.find(option => option.value === value) ?? options[0];
  const setOpen = (open: boolean) => {
    setExpanded(open);
    Animated.timing(animation, {
      toValue: open ? 1 : 0,
      duration: open ? 220 : 170,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  return (
    <View>
      <Text className="mb-2 text-sm font-medium text-text-primary">
        {label}
      </Text>
      <Pressable
        accessibilityLabel={`${label}: ${selected.label}`}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        className="min-h-[52px] flex-row items-center justify-between rounded-lg border border-border-light bg-surface px-4"
        onPress={() => setOpen(!expanded)}
      >
        <Text className="mr-3 flex-1 text-base text-text-primary">
          {selected.label}
        </Text>
        <Animated.View
          style={{
            transform: [
              {
                rotate: animation.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '180deg'],
                }),
              },
            ],
          }}
        >
          <MaterialCommunityIcons
            color={colors.textMuted}
            name="chevron-down"
            size={22}
          />
        </Animated.View>
      </Pressable>
      <Animated.View
        accessibilityElementsHidden={!expanded}
        importantForAccessibility={expanded ? 'yes' : 'no-hide-descendants'}
        pointerEvents={expanded ? 'auto' : 'none'}
        className="overflow-hidden rounded-lg bg-surface"
        style={{
          borderColor: colors.borderLight,
          borderWidth: animation,
          marginTop: animation.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 8],
          }),
          maxHeight: animation.interpolate({
            inputRange: [0, 1],
            outputRange: [0, options.length * 56],
          }),
          opacity: animation,
          transform: [
            {
              translateY: animation.interpolate({
                inputRange: [0, 1],
                outputRange: [-6, 0],
              }),
            },
          ],
        }}
      >
        {options.map(option => {
          const isSelected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityLabel={`${label} option ${option.label}`}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              className={[
                'min-h-[48px] flex-row items-center justify-between border-b border-divider px-4 py-3',
                isSelected ? 'bg-ambient' : 'bg-surface',
              ].join(' ')}
              onPress={() => {
                onChange(option.value);
                setOpen(false);
              }}
            >
              <Text className="flex-1 text-sm text-text-primary">
                {option.label}
              </Text>
              {isSelected ? (
                <MaterialCommunityIcons
                  color={colors.primary}
                  name="check"
                  size={20}
                />
              ) : null}
            </Pressable>
          );
        })}
      </Animated.View>
    </View>
  );
}

function DetailRow({
  label,
  value,
  isLast = false,
}: {
  label: string;
  value: string;
  isLast?: boolean;
}) {
  return (
    <View
      className={['gap-1 py-3', isLast ? '' : 'border-b border-divider'].join(
        ' ',
      )}
    >
      <Text className="text-xs font-medium text-text-muted">{label}</Text>
      <Text className="text-sm leading-5 text-text-primary">{value}</Text>
    </View>
  );
}

function Notice() {
  return (
    <View className="flex-row gap-3 rounded-xl bg-icon-surface p-4">
      <MaterialCommunityIcons
        color={colors.textMuted}
        name="information-outline"
        size={21}
      />
      <Text className="flex-1 text-xs leading-5 text-text-muted">
        Secure document upload and issuer verification require the backend
        service. Saving these details does not make the coach verified.
      </Text>
    </View>
  );
}

function PrimaryButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className="min-h-[52px] items-center justify-center rounded-xl bg-primary px-6"
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })}
    >
      <Text className="text-sm font-semibold text-white">{label}</Text>
    </Pressable>
  );
}

function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return (
    Number.isFinite(date.getTime()) &&
    date.getUTCFullYear() === Number(value.slice(0, 4)) &&
    date.getUTCMonth() + 1 === Number(value.slice(5, 7)) &&
    date.getUTCDate() === Number(value.slice(8, 10))
  );
}
