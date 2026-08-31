import { useEffect, useState } from 'react';
import { Alert, StatusBar } from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

import type { LearnerTab } from './src/components/navigation/LearnerTabBar';
import type { OnboardingRole } from './src/features/onboarding/components/RoleOptionCard';
import { CoachProfileSetupScreen } from './src/features/coach-application/screens/CoachProfileSetupScreen';
import { CoachDetailScreen } from './src/features/coaches/screens/CoachDetailScreen';
import { ExploreScreen } from './src/features/explore/screens/ExploreScreen';
import { FavoritesScreen } from './src/features/favorites/screens/FavoritesScreen';
import { GroupSessionDetailScreen } from './src/features/explore/screens/GroupSessionDetailScreen';
import { ChatScreen } from './src/features/messaging/screens/ChatScreen';
import { InboxScreen } from './src/features/messaging/screens/InboxScreen';
import { LearnerPersonalizationScreen } from './src/features/onboarding/screens/LearnerPersonalizationScreen';
import { RoleSelectionScreen } from './src/features/onboarding/screens/RoleSelectionScreen';
import { SplashScreen } from './src/features/onboarding/screens/SplashScreen';
import { WelcomeScreen } from './src/features/onboarding/screens/WelcomeScreen';
import { AccountSettingsScreen } from './src/features/profile/screens/AccountSettingsScreen';
import { MyReviewsScreen } from './src/features/profile/screens/MyReviewsScreen';
import { NotificationsScreen } from './src/features/profile/screens/NotificationsScreen';
import { PaymentMethodsScreen } from './src/features/profile/screens/PaymentMethodsScreen';
import { PersonalInformationScreen } from './src/features/profile/screens/PersonalInformationScreen';
import { ProfileScreen } from './src/features/profile/screens/ProfileScreen';
import { TrainingPreferencesScreen } from './src/features/profile/screens/TrainingPreferencesScreen';
import { TrainingScreen } from './src/features/training/screens/TrainingScreen';
import { setUnauthorizedHandler } from './src/utils/api';

import './global.css';

type AppScreen =
  | 'splash'
  | 'welcome'
  | 'role-selection'
  | 'learner-personalization'
  | 'coach-profile-setup'
  | 'explore'
  | 'favorites'
  | 'training'
  | 'inbox'
  | 'chat'
  | 'profile'
  | 'my-reviews'
  | 'payment-methods'
  | 'training-preferences'
  | 'personal-information'
  | 'notifications'
  | 'account-settings'
  | 'coach-detail'
  | 'group-session-detail';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']}>
        <OnboardingFlow />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function OnboardingFlow() {
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [selectedRole, setSelectedRole] = useState<OnboardingRole | null>(null);

  useEffect(() => {
    setUnauthorizedHandler(() => setScreen('welcome'));

    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    if (screen !== 'splash') {
      return;
    }

    const timeout = setTimeout(() => setScreen('welcome'), 1400);
    return () => clearTimeout(timeout);
  }, [screen]);

  if (screen === 'splash') {
    return <SplashScreen />;
  }

  if (screen === 'role-selection') {
    return (
      <RoleSelectionScreen
        onContinue={() => {
          setScreen(
            selectedRole === 'coach'
              ? 'coach-profile-setup'
              : 'learner-personalization',
          );
        }}
        onSelectRole={setSelectedRole}
        selectedRole={selectedRole}
      />
    );
  }

  if (screen === 'learner-personalization') {
    return (
      <LearnerPersonalizationScreen
        onComplete={() => setScreen('explore')}
      />
    );
  }

  const showPrototypeMessage = (message: string) => {
    Alert.alert('Whale', message);
  };

  const selectLearnerTab = (tab: LearnerTab) => {
    setScreen(tab === 'favorite' ? 'favorites' : tab);
  };

  if (screen === 'coach-profile-setup') {
    return (
      <CoachProfileSetupScreen
        onComplete={() => setScreen('explore')}
        onUploadCertificate={() =>
          showPrototypeMessage('Certificate picker will open here.')
        }
        onUploadVideo={() =>
          showPrototypeMessage('Video picker will open here.')
        }
      />
    );
  }

  if (screen === 'coach-detail') {
    return (
      <CoachDetailScreen
        onBack={() => setScreen('explore')}
        onBook={() =>
          showPrototypeMessage('Booking flow will open with the selected package.')
        }
        onMessage={() => setScreen('chat')}
      />
    );
  }

  if (screen === 'group-session-detail') {
    return (
      <GroupSessionDetailScreen
        onBack={() => setScreen('explore')}
        onJoin={() =>
          showPrototypeMessage('Group session checkout will open here.')
        }
        onViewCoach={() => setScreen('coach-detail')}
      />
    );
  }

  if (screen === 'explore') {
    return (
      <ExploreScreen
        firstName="Hoon"
        location="Burnaby, BC"
        onBookCoach={() => setScreen('coach-detail')}
        onChangeLocation={() =>
          showPrototypeMessage('Location selection will open here.')
        }
        onJoinSession={() => setScreen('group-session-detail')}
        onOpenFilters={() =>
          showPrototypeMessage('Coach filters will open here.')
        }
        onSelectCoach={() => setScreen('coach-detail')}
        onSelectTab={selectLearnerTab}
        onViewAllCoaches={() =>
          showPrototypeMessage('All nearby coaches will open here.')
        }
        onViewAllSessions={() =>
          showPrototypeMessage('All group sessions will open here.')
        }
      />
    );
  }

  if (screen === 'favorites') {
    return (
      <FavoritesScreen
        onNotifications={() =>
          showPrototypeMessage('Notifications will open here.')
        }
        onOpenCoach={() => setScreen('coach-detail')}
        onSearch={() => showPrototypeMessage('Search will open here.')}
        onSelectTab={selectLearnerTab}
      />
    );
  }

  if (screen === 'training') {
    return (
      <TrainingScreen
        onMessage={() => setScreen('chat')}
        onNotifications={() =>
          showPrototypeMessage('Notifications will open here.')
        }
        onReschedule={() =>
          showPrototypeMessage('Rescheduling will open here.')
        }
        onScheduleNext={() =>
          showPrototypeMessage('Session scheduling will open here.')
        }
        onSearch={() => showPrototypeMessage('Search will open here.')}
        onSelectTab={selectLearnerTab}
      />
    );
  }

  if (screen === 'inbox') {
    return (
      <InboxScreen
        onNotifications={() =>
          showPrototypeMessage('Notifications will open here.')
        }
        onOpenThread={() => setScreen('chat')}
        onSearch={() => showPrototypeMessage('Search will open here.')}
        onSelectTab={selectLearnerTab}
      />
    );
  }

  if (screen === 'chat') {
    return (
      <ChatScreen
        onAddAttachment={() =>
          showPrototypeMessage('Attachment options will open here.')
        }
        onBack={() => setScreen('inbox')}
        onCall={() => showPrototypeMessage('Calling Daniel Park.')}
        onMore={() =>
          showPrototypeMessage('Conversation options will open here.')
        }
      />
    );
  }

  if (screen === 'profile') {
    return (
      <ProfileScreen
        onAccountSettings={() => setScreen('account-settings')}
        onBecomeCoach={() => setScreen('coach-profile-setup')}
        onEditPhoto={() =>
          showPrototypeMessage('Profile photo options will open here.')
        }
        onLogout={() =>
          Alert.alert('Log out', 'Are you sure you want to log out?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log out', style: 'destructive' },
          ])
        }
        onMyReviews={() => setScreen('my-reviews')}
        onNotifications={() => setScreen('notifications')}
        onNotificationsShortcut={() => setScreen('notifications')}
        onPaymentMethods={() => setScreen('payment-methods')}
        onPersonalInformation={() => setScreen('personal-information')}
        onSearch={() => showPrototypeMessage('Search will open here.')}
        onSelectTab={selectLearnerTab}
        onSupportItem={item =>
          showPrototypeMessage(`${item} will open here.`)
        }
        onTrainingPreferences={() => setScreen('training-preferences')}
      />
    );
  }

  if (screen === 'my-reviews') {
    return <MyReviewsScreen onBack={() => setScreen('profile')} />;
  }

  if (screen === 'payment-methods') {
    return (
      <PaymentMethodsScreen
        onAddMethod={() =>
          showPrototypeMessage('Secure payment method setup will open here.')
        }
        onBack={() => setScreen('profile')}
      />
    );
  }

  if (screen === 'training-preferences') {
    return (
      <TrainingPreferencesScreen
        onAddSport={() =>
          showPrototypeMessage('Additional sports will open here.')
        }
        onBack={() => setScreen('profile')}
        onSave={() => {
          showPrototypeMessage('Training preferences saved.');
          setScreen('profile');
        }}
      />
    );
  }

  if (screen === 'personal-information') {
    return (
      <PersonalInformationScreen
        onBack={() => setScreen('profile')}
        onEditPhoto={() =>
          showPrototypeMessage('Profile photo options will open here.')
        }
        onSave={() => {
          showPrototypeMessage('Personal information saved.');
          setScreen('profile');
        }}
      />
    );
  }

  if (screen === 'notifications') {
    return <NotificationsScreen onBack={() => setScreen('profile')} />;
  }

  if (screen === 'account-settings') {
    return (
      <AccountSettingsScreen
        onBack={() => setScreen('profile')}
        onDeleteAccount={() =>
          Alert.alert(
            'Delete account?',
            'This permanently removes your Whale account and data.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive' },
            ],
          )
        }
        onOpenItem={item =>
          showPrototypeMessage(`${item} will open here.`)
        }
      />
    );
  }

  const showUnavailableMessage = () => {
    Alert.alert('Coming soon', 'Authentication will be connected next.');
  };

  return (
    <WelcomeScreen
      onContinueWithApple={showUnavailableMessage}
      onContinueWithEmail={showUnavailableMessage}
      onGetStarted={() => setScreen('role-selection')}
      onLogin={showUnavailableMessage}
    />
  );
}

export default App;
