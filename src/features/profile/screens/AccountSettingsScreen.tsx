import { ScrollView, View } from 'react-native';

import {
  SettingsGroup,
  type SettingItem,
} from '../../../components/common/SettingsGroup';
import { TaskHeader } from '../../../components/navigation/TaskHeader';

interface AccountSettingsScreenProps {
  onBack: () => void;
  onOpenItem: (item: string) => void;
  onDeleteAccount: () => void;
}

export function AccountSettingsScreen({
  onBack,
  onOpenItem,
  onDeleteAccount,
}: AccountSettingsScreenProps) {
  const accountItems: SettingItem[] = [
    {
      id: 'password',
      label: 'Change Password',
      description: 'Update your six-digit app password',
      icon: 'lock',
      onPress: () => onOpenItem('Change Password'),
    },
    {
      id: 'privacy',
      label: 'Privacy Settings',
      description: 'Manage who sees your activity',
      icon: 'shield-half-full',
      onPress: () => onOpenItem('Privacy Settings'),
    },
    {
      id: 'blocked',
      label: 'Blocked Users',
      description: 'Review and manage blocked accounts',
      icon: 'block-helper',
      onPress: () => onOpenItem('Blocked Users'),
    },
  ];
  const destructiveItems: SettingItem[] = [
    {
      id: 'delete',
      label: 'Delete Local Data',
      description: 'Clear data saved on this device',
      icon: 'delete-forever',
      destructive: true,
      onPress: onDeleteAccount,
    },
  ];

  return (
    <View className="flex-1 bg-background">
      <TaskHeader onBack={onBack} title="Account Settings" />
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-10 px-5 py-6">
          <SettingsGroup items={accountItems} />
          <SettingsGroup items={destructiveItems} />
        </View>
      </ScrollView>
    </View>
  );
}
