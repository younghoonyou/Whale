import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { useLocalState } from '../../../state/LocalData';
import { FormField } from '../../../components/common/FormField';
import { TaskHeader } from '../../../components/navigation/TaskHeader';
import { colors } from '../../../theme/tokens';

interface PersonalInformationScreenProps {
  onBack: () => void;
  onEditPhoto: () => void;
  onSave: () => void;
}

export function PersonalInformationScreen({
  onBack,
  onSave,
}: PersonalInformationScreenProps) {
  const [saved, setSaved] = useLocalState('personal', {
    fullName: 'Hoon Yu',
    email: '',
    phone: '',
    birthDate: '',
  });
  const [photo, setPhoto] = useLocalState('photo', 0);
  const [error, setError] = useState('');
  const [fullName, setFullName] = useState(saved.fullName);
  const [email, setEmail] = useState(saved.email);
  const [phone, setPhone] = useState(saved.phone);
  const [birthDate, setBirthDate] = useState(saved.birthDate);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background"
    >
      <TaskHeader onBack={onBack} title="Personal Info" />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-12"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-10 px-5 py-6">
          <View className="items-center">
            <View className="overflow-hidden rounded-full border-2 border-white">
              <Image
                accessibilityLabel={fullName || 'Profile photo'}
                className="h-24 w-24 rounded-full"
                source={
                  photo === 1
                    ? require('../../../assets/images/profile-personal-info.png')
                    : require('../../../assets/images/profile-hoon.png')
                }
              />
              <Pressable
                accessibilityLabel="Edit profile picture"
                accessibilityRole="button"
                className="absolute bottom-0 left-0 right-0 items-center bg-primary/80 py-1"
                onPress={() => setPhoto(current => (current === 0 ? 1 : 0))}
              >
                <MaterialCommunityIcons
                  color={colors.surface}
                  name="pencil"
                  size={14}
                />
              </Pressable>
            </View>
            <Text className="mt-5 max-w-[320px] text-center text-base leading-6 text-text-muted">
              Ensure your details match your official ID for secure transaction
              processing.
            </Text>
          </View>

          {error ? <Text accessibilityRole="alert">{error}</Text> : null}
          <View className="gap-6">
            <FormField
              iconName="account-outline"
              label="Full Name"
              onChangeText={setFullName}
              placeholder="Full name"
              value={fullName}
            />
            <View className="gap-2">
              <FormField
                iconName="email-outline"
                keyboardType="email-address"
                label="Email Address"
                onChangeText={setEmail}
                placeholder="Email address"
                value={email}
              />
              <Text className="px-1 text-xs leading-4 text-text-muted">
                Used for receipts and secure account recovery.
              </Text>
            </View>
            <FormField
              iconName="phone-outline"
              keyboardType="phone-pad"
              label="Phone Number"
              onChangeText={setPhone}
              placeholder="Phone number"
              value={phone}
            />
            <FormField
              iconName="calendar-blank-outline"
              keyboardType="numbers-and-punctuation"
              label="Date of Birth"
              onChangeText={setBirthDate}
              placeholder="MM/DD/YYYY"
              value={birthDate}
            />
          </View>
        </View>
      </ScrollView>
      <View className="flex-row gap-1 border-t border-divider/30 bg-surface/90 px-5 py-4">
        <Pressable
          accessibilityRole="button"
          className="min-h-[52px] flex-1 items-center justify-center rounded-xl bg-divider px-4"
          onPress={onBack}
        >
          <Text className="text-sm font-medium leading-5 text-text-muted">
            Cancel
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          className="min-h-[52px] flex-[2] flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4"
          onPress={() => {
            if (
              !fullName.trim() ||
              (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            ) {
              setError('Enter your name and a valid email address.');
              return;
            }
            if (birthDate && !/^\d{2}\/\d{2}\/\d{4}$/.test(birthDate)) {
              setError('Use MM/DD/YYYY for your date of birth.');
              return;
            }
            setSaved({
              fullName: fullName.trim(),
              email: email.trim(),
              phone,
              birthDate,
            });
            onSave();
          }}
        >
          <Text className="text-sm font-medium leading-5 text-white">
            Save Changes
          </Text>
          <MaterialCommunityIcons
            color={colors.surface}
            name="check"
            size={17}
          />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
