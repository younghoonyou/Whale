import { Pressable, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../theme/tokens';

export type LearnerTab =
  | 'explore'
  | 'favorite'
  | 'training'
  | 'inbox'
  | 'profile';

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
    label: 'Favorites',
    icon: 'heart-outline',
    activeIcon: 'heart',
  },
  {
    id: 'training',
    label: 'Training',
    icon: 'calendar-blank-outline',
    activeIcon: 'calendar-blank',
  },
  {
    id: 'inbox',
    label: 'Inbox',
    icon: 'message-text-outline',
    activeIcon: 'message-text',
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: 'account-outline',
    activeIcon: 'account',
  },
];

export function LearnerTabBar({ activeTab, onSelectTab }: LearnerTabBarProps) {
  return (
    <View className="flex-row border-t border-divider bg-surface px-2 pb-2 pt-1">
      {tabs.map(tab => {
        const isActive = tab.id === activeTab;

        return (
          <Pressable
            key={tab.id}
            accessibilityLabel={tab.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            className="min-h-[58px] flex-1 items-center justify-center rounded-md px-1"
            onPress={() => onSelectTab(tab.id)}
            style={({ pressed }) => ({
              opacity: pressed ? 0.68 : 1,
            })}
          >
            <View
              className={[
                'h-7 min-w-11 items-center justify-center rounded-full px-3',
                isActive ? 'bg-primary-soft' : 'bg-transparent',
              ].join(' ')}
            >
              <MaterialCommunityIcons
                color={isActive ? colors.primary : colors.textSubtle}
                name={isActive ? tab.activeIcon : tab.icon}
                size={21}
              />
            </View>
            <Text
              className={[
                'mt-0.5 text-center text-[10px] leading-[15px]',
                isActive
                  ? 'font-bold text-text-brand'
                  : 'font-medium text-text-subtle',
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
