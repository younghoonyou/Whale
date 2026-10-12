import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import {
  SettingsGroup,
  type SettingItem,
} from '../../../components/common/SettingsGroup';
import {
  LearnerTabBar,
  type LearnerTab,
} from '../../../components/navigation/LearnerTabBar';
import { TopAppBar } from '../../../components/navigation/TopAppBar';
import { useLocalState } from '../../../state/LocalData';
import { colors } from '../../../theme/tokens';

interface ProfileScreenProps {
  onSelectTab: (tab: LearnerTab) => void;
  onSearch: () => void;
  onNotificationsShortcut: () => void;
  onMyReviews: () => void;
  onPaymentMethods: () => void;
  onTrainingPreferences: () => void;
  onBecomeCoach: () => void;
  onPersonalInformation: () => void;
  onNotifications: () => void;
  onAccountSettings: () => void;
  onSupportItem: (item: string) => void;
  onEditPhoto: () => void;
  onLogout: () => void;
}

export function ProfileScreen({
  onSelectTab,
  onSearch,
  onNotificationsShortcut,
  onMyReviews,
  onPaymentMethods,
  onTrainingPreferences,
  onBecomeCoach,
  onPersonalInformation,
  onNotifications,
  onAccountSettings,
  onSupportItem,
  onEditPhoto,
  onLogout,
}: ProfileScreenProps) {
  const [personal] = useLocalState('personal', { fullName: 'Hoon Yu' });
  const [location] = useLocalState('location', 'Burnaby, BC');
  const [photo] = useLocalState('photo', 0);
  const activityItems: SettingItem[] = [
    {
      id: 'reviews',
      label: 'My reviews',
      icon: 'message-star-outline',
      onPress: onMyReviews,
    },
    {
      id: 'training',
      label: 'Training preferences',
      icon: 'tune-variant',
      onPress: onTrainingPreferences,
    },
  ];
  const paymentItems: SettingItem[] = [
    {
      id: 'payments',
      label: 'Payment methods',
      description: 'Manage saved payment options',
      icon: 'credit-card-outline',
      onPress: onPaymentMethods,
    },
  ];
  const accountItems: SettingItem[] = [
    {
      id: 'personal',
      label: 'Personal information',
      icon: 'badge-account-outline',
      onPress: onPersonalInformation,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: 'bell-outline',
      onPress: onNotifications,
    },
    {
      id: 'settings',
      label: 'Account settings',
      icon: 'cog-outline',
      onPress: onAccountSettings,
    },
  ];
  const supportItems: SettingItem[] = [
    {
      id: 'help',
      label: 'Get help',
      icon: 'help-circle-outline',
      onPress: () => onSupportItem('Get help'),
    },
    {
      id: 'safety',
      label: 'Safety',
      icon: 'shield-outline',
      onPress: () => onSupportItem('Safety'),
    },
    {
      id: 'legal',
      label: 'Legal',
      icon: 'file-certificate-outline',
      onPress: () => onSupportItem('Legal'),
    },
  ];

  return (
    <View className="flex-1 bg-background">
      <TopAppBar
        onNotifications={onNotificationsShortcut}
        onSearch={onSearch}
        title="Profile"
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-12"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-7 px-5 pb-4 pt-3">
          <View className="items-center pb-1 pt-2">
            <View>
              <Image
                accessibilityLabel={personal.fullName}
                className="h-24 w-24 rounded-full border-4 border-white"
                source={
                  photo === 1
                    ? require('../../../assets/images/profile-personal-info.png')
                    : require('../../../assets/images/profile-hoon.png')
                }
              />
              <Pressable
                accessibilityLabel="Edit profile picture"
                accessibilityRole="button"
                className="absolute bottom-0 right-0 h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-primary"
                onPress={onEditPhoto}
              >
                <MaterialCommunityIcons
                  color={colors.surface}
                  name="pencil"
                  size={15}
                />
              </Pressable>
            </View>
            <Text className="mt-4 text-xl font-semibold leading-7 text-text-primary">
              {personal.fullName}
            </Text>
            <View className="mt-1 flex-row items-center gap-1 rounded-full bg-accent/30 px-3 py-1">
              <MaterialCommunityIcons
                color={colors.primary}
                name="school-outline"
                size={14}
              />
              <Text className="text-xs font-medium leading-4 text-text-brand">
                Learner
              </Text>
            </View>
            <View className="mt-2 flex-row items-center gap-1">
              <MaterialCommunityIcons
                color={colors.textSubtle}
                name="map-marker-outline"
                size={14}
              />
              <Text className="text-xs text-text-secondary">{location}</Text>
            </View>
          </View>

          <ProfileSection label="MY ACTIVITY">
            <SettingsGroup compact items={activityItems} />
          </ProfileSection>

          <ProfileSection label="PAYMENTS">
            <SettingsGroup compact items={paymentItems} />
          </ProfileSection>

          <ProfileSection label="COACHING">
            <Pressable
              accessibilityRole="button"
              className="overflow-hidden rounded-lg border border-border bg-primary-soft p-5"
              onPress={onBecomeCoach}
              style={({ pressed }) => ({ opacity: pressed ? 0.84 : 1 })}
            >
              <View className="h-11 w-11 items-center justify-center rounded-md bg-primary">
                <MaterialCommunityIcons
                  color={colors.surface}
                  name="whistle-outline"
                  size={22}
                />
              </View>
              <Text className="mt-4 text-xl font-bold leading-7 text-text-brand">
                Become a coach
              </Text>
              <Text className="mt-1 max-w-[310px] text-sm leading-5 text-text-secondary">
                Turn your experience into coaching sessions and connect with
                local learners.
              </Text>
              <View className="mt-3 flex-row items-center gap-2">
                <Text className="text-sm font-semibold leading-5 text-text-brand">
                  Get started
                </Text>
                <MaterialCommunityIcons
                  color={colors.primary}
                  name="arrow-right"
                  size={16}
                />
              </View>
            </Pressable>
          </ProfileSection>

          <ProfileSection label="ACCOUNT">
            <SettingsGroup compact items={accountItems} />
          </ProfileSection>
          <ProfileSection label="SUPPORT">
            <SettingsGroup compact items={supportItems} />
          </ProfileSection>

          <Pressable
            accessibilityRole="button"
            className="min-h-11 items-center justify-center"
            onPress={onLogout}
          >
            <Text className="text-sm font-medium leading-5 text-alert">
              Log out
            </Text>
          </Pressable>
        </View>
      </ScrollView>
      <LearnerTabBar activeTab="profile" onSelectTab={onSelectTab} />
    </View>
  );
}

function ProfileSection({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-2">
      <Text className="px-2 text-sm font-medium leading-5 tracking-[0.7px] text-text-muted">
        {label}
      </Text>
      {children}
    </View>
  );
}
