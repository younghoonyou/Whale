import { Pressable, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../theme/tokens';

export type LearnerTab = 'explore' | 'favorite' | 'training' | 'inbox' | 'profile';

interface LearnerTabBarProps {
  activeTab: LearnerTab;
  onSelectTab: (tab: LearnerTab) => void;
}

const tabs: ReadonlyArray<{
  id: LearnerTab;
  label: string;
  icon: string;
  activeIcon: string;
}> = [
  {
    id: 'explore',
    label: 'Explore',
    icon: 'compass-outline',
    activeIcon: 'compass',
  },
  {
    id: 'favorite',
    label: 'Favorite',
    icon: 'heart-outline',
    activeIcon: 'heart',
  },
  {
    id: 'training',
    label: 'Training',
    icon: 'dumbbell',
    activeIcon: 'dumbbell',
  },
  {
    id: 'inbox',
    label: 'Inbox',
    icon: 'email-outline',
    activeIcon: 'email',
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: 'account-outline',
    activeIcon: 'account',
  },
];

export function LearnerTabBar({
  activeTab,
  onSelectTab,
}: LearnerTabBarProps) {
  return (
    <View className="flex-row border-t border-border-light/30 bg-background/95 px-2 pb-2 pt-1">
      {tabs.map(tab => {
        const isActive = tab.id === activeTab;

        return (
          <Pressable
            key={tab.id}
            accessibilityLabel={tab.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            className="min-h-14 flex-1 items-center justify-center rounded-lg px-1"
            onPress={() => onSelectTab(tab.id)}
          >
            <MaterialCommunityIcons
              color={isActive ? colors.primary : colors.link}
              name={isActive ? tab.activeIcon : tab.icon}
              size={21}
            />
            <Text
              className={[
                'mt-1 text-center text-[10px] leading-[15px]',
                isActive
                  ? 'font-bold text-text-brand'
                  : 'font-medium text-link',
              ].join(' ')}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
