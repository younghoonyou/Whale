import { useEffect, useState } from 'react';
import { Alert, BackHandler, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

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
import {
  LocalDataProvider,
  useLocalState,
  useClearLocalData,
} from './src/state/LocalData';
import { ActionScreen } from './src/features/actions/screens/ActionScreen';
import { coaches, groupSessions } from './src/state/catalog';
import { clearAuthToken, setUnauthorizedHandler } from './src/utils/api';

import { AppLock, useAppLock } from './src/features/security/AppLock';
import { PasscodeScreen } from './src/features/security/PasscodeScreen';
import { SupportScreen } from './src/features/profile/screens/SupportScreen';
import { BlockedUsersScreen } from './src/features/profile/screens/BlockedUsersScreen';
import { PageTransition } from './src/components/navigation/PageTransition';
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
        <AppLock>
          <LocalDataProvider>
            <OnboardingFlow />
          </LocalDataProvider>
        </AppLock>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function OnboardingFlow() {
  const { locked } = useAppLock();
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [supportReturn, setSupportReturn] = useState<string | null>(null);
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [selectedRole, setSelectedRole] = useState<OnboardingRole | null>(null);
  const [action, setAction] = useState<{
    title: string;
    planTitle?: string;
    planId?: string;
  } | null>(null);
  const [coachId, setCoachId] = useState(coaches[0].id);
  const [sessionId, setSessionId] = useState(groupSessions[0].id);
  const [thread, setThread] = useState('Daniel Park');
  const [returnScreen, setReturnScreen] = useState<AppScreen>('explore');
  const [groupReturn, setGroupReturn] = useState<AppScreen>('explore');
  const [notificationReturn, setNotificationReturn] =
    useState<AppScreen>('profile');
  const [location] = useLocalState('location', 'Burnaby, BC');
  const [personal] = useLocalState('personal', { fullName: 'Hoon Yu' });
  const clearLocalData = useClearLocalData();
  const openAction = (title: string, planTitle?: string, planId?: string) => {
    setDirection('forward');
    setSupportReturn(null);
    setAction({ title, planTitle, planId });
  };
  const closeAction = () => {
    setDirection('back');
    if (supportReturn) {
      setAction({ title: supportReturn });
      setSupportReturn(null);
    } else {
      setAction(null);
    }
  };
  useEffect(() => {
    if (locked) {
      setAction(current =>
        current?.title === 'Change Password' ? null : current,
      );
    }
  }, [locked]);
  const navigate = (next: AppScreen, back = false) => {
    setDirection(back ? 'back' : 'forward');
    setAction(null);
    setScreen(next);
  };
  const openCoach = (id: string) => {
    setCoachId(id);
    setReturnScreen(screen);
    navigate('coach-detail');
  };
  const openSession = (id: string) => {
    setSessionId(id);
    setGroupReturn(screen === 'group-session-detail' ? 'explore' : screen);
    navigate('group-session-detail');
  };
  const openChat = (name = 'Daniel Park') => {
    setThread(name);
    navigate('chat');
  };
  const notifications = () => {
    setNotificationReturn(screen);
    navigate('notifications');
  };
  const search = () => openAction('Search');
  const selectLearnerTab = (tab: LearnerTab) =>
    navigate(tab === 'favorite' ? 'favorites' : tab);
  const logout = async () => {
    try {
      await clearAuthToken();
      setSelectedRole(null);
      navigate('welcome');
    } catch {
      Alert.alert('Unable to log out', 'Please try again.');
    }
  };
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAction(null);
      setScreen('welcome');
    });
    return () => setUnauthorizedHandler(null);
  }, []);
  useEffect(() => {
    if (screen !== 'splash') {
      return;
    }
    const timeout = setTimeout(() => setScreen('welcome'), 1400);
    return () => clearTimeout(timeout);
  }, [screen]);
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (locked) {
          return true;
        }
        setDirection('back');
        if (action) {
          if (supportReturn) {
            setAction({ title: supportReturn });
            setSupportReturn(null);
          } else {
            setAction(null);
          }
          return true;
        }
        if (screen === 'welcome' || screen === 'splash') {
          return false;
        }
        setScreen(
          screen === 'chat'
            ? 'inbox'
            : screen === 'group-session-detail'
            ? groupReturn
            : screen === 'coach-detail'
            ? returnScreen
            : screen === 'notifications'
            ? notificationReturn
            : [
                'my-reviews',
                'payment-methods',
                'training-preferences',
                'personal-information',
                'account-settings',
              ].includes(screen)
            ? 'profile'
            : screen === 'role-selection'
            ? 'welcome'
            : screen === 'learner-personalization' ||
              screen === 'coach-profile-setup'
            ? 'role-selection'
            : 'explore',
        );
        return true;
      },
    );
    return () => subscription.remove();
  }, [
    screen,
    action,
    returnScreen,
    groupReturn,
    notificationReturn,
    locked,
    supportReturn,
  ]);

  const renderScreen = () => {
    if (action?.title === 'Change Password') {
      return (
        <PasscodeScreen
          mode="change"
          onBack={closeAction}
          onSubmit={async () => {
            closeAction();
          }}
        />
      );
    }
    if (action?.title === 'Blocked Users') {
      return <BlockedUsersScreen onBack={closeAction} />;
    }
    if (
      action &&
      (action.title === 'Legal' ||
        action.title === 'Safety' ||
        action.title === 'Get help')
    ) {
      return (
        <SupportScreen
          key={action.title}
          page={action.title}
          onBack={closeAction}
          onBlocked={() => {
            setSupportReturn(action.title);
            setDirection('forward');
            setAction({ title: 'Blocked Users' });
          }}
        />
      );
    }
    if (action) {
      return (
        <ActionScreen
          key={`${action.title}-${action.planId ?? ''}`}
          {...action}
          onBack={closeAction}
          onCoach={openCoach}
          onSession={openSession}
          onTraining={() => navigate('training')}
        />
      );
    }
    if (screen === 'splash') {
      return <SplashScreen />;
    }
    if (screen === 'role-selection') {
      return (
        <RoleSelectionScreen
          selectedRole={selectedRole}
          onSelectRole={setSelectedRole}
          onContinue={() =>
            navigate(
              selectedRole === 'coach'
                ? 'coach-profile-setup'
                : 'learner-personalization',
            )
          }
        />
      );
    }
    if (screen === 'learner-personalization') {
      return (
        <LearnerPersonalizationScreen onComplete={() => navigate('explore')} />
      );
    }
    if (screen === 'coach-profile-setup') {
      return (
        <CoachProfileSetupScreen
          onComplete={() => navigate('explore')}
          onUploadCertificate={() => openAction('Certificate upload')}
          onUploadVideo={() => openAction('Video upload')}
        />
      );
    }
    if (screen === 'explore') {
      return (
        <ExploreScreen
          firstName={personal.fullName.split(' ')[0]}
          location={location}
          onBookCoach={openCoach}
          onChangeLocation={() => openAction('Location')}
          onJoinSession={openSession}
          onOpenFilters={() => openAction('Filters')}
          onSelectCoach={openCoach}
          onSelectTab={selectLearnerTab}
          onViewAllCoaches={() => openAction('All coaches')}
          onViewAllSessions={() => openAction('All group sessions')}
        />
      );
    }
    if (screen === 'coach-detail') {
      return (
        <CoachDetailScreen
          coachId={coachId}
          onBack={() => navigate(returnScreen, true)}
          onBook={(label, price) =>
            openAction(
              'Plan training',
              `${
                coaches.find(coach => coach.id === coachId)?.name
              } · ${label} · $${price}`,
            )
          }
          onMessage={() =>
            openChat(coaches.find(coach => coach.id === coachId)?.name)
          }
        />
      );
    }
    if (screen === 'group-session-detail') {
      const session = groupSessions.find(item => item.id === sessionId)!;
      return (
        <GroupSessionDetailScreen
          sessionId={sessionId}
          onBack={() => navigate(groupReturn, true)}
          onJoin={() =>
            openAction(
              'Plan group session',
              `${session.title} · $${session.pricePerPerson}`,
            )
          }
          onViewCoach={() =>
            openCoach(
              coaches.find(coach => coach.name === session.coachName)!.id,
            )
          }
        />
      );
    }
    if (screen === 'favorites') {
      return (
        <FavoritesScreen
          onNotifications={notifications}
          onOpenCoach={openCoach}
          onSearch={search}
          onSelectTab={selectLearnerTab}
        />
      );
    }
    if (screen === 'training') {
      return (
        <TrainingScreen
          onMessage={() => openChat()}
          onNotifications={notifications}
          onReschedule={id => openAction('Reschedule plan', undefined, id)}
          onScheduleNext={() => openAction('Schedule next session')}
          onSearch={search}
          onSelectTab={selectLearnerTab}
        />
      );
    }
    if (screen === 'inbox') {
      return (
        <InboxScreen
          onNotifications={notifications}
          onOpenThread={openChat}
          onSearch={search}
          onSelectTab={selectLearnerTab}
        />
      );
    }
    if (screen === 'chat') {
      return (
        <ChatScreen
          key={thread}
          name={thread}
          onAddAttachment={() => openAction('Attachment')}
          onBack={() => navigate('inbox', true)}
          onCall={() => openAction('Call')}
          onMore={() => openAction('Conversation options', thread)}
        />
      );
    }
    if (screen === 'profile') {
      return (
        <ProfileScreen
          onAccountSettings={() => navigate('account-settings')}
          onBecomeCoach={() => navigate('coach-profile-setup')}
          onEditPhoto={() => openAction('Profile photo')}
          onLogout={() =>
            Alert.alert('Log out', 'Leave this device session?', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Log out',
                style: 'destructive',
                onPress: () => {
                  void logout();
                },
              },
            ])
          }
          onMyReviews={() => navigate('my-reviews')}
          onNotifications={notifications}
          onNotificationsShortcut={notifications}
          onPaymentMethods={() => navigate('payment-methods')}
          onPersonalInformation={() => navigate('personal-information')}
          onSearch={search}
          onSelectTab={selectLearnerTab}
          onSupportItem={title => openAction(title)}
          onTrainingPreferences={() => navigate('training-preferences')}
        />
      );
    }
    if (screen === 'my-reviews') {
      return <MyReviewsScreen onBack={() => navigate('profile', true)} />;
    }
    if (screen === 'payment-methods') {
      return <PaymentMethodsScreen onBack={() => navigate('profile', true)} />;
    }
    if (screen === 'training-preferences') {
      return (
        <TrainingPreferencesScreen
          onBack={() => navigate('profile', true)}
          onSave={() => navigate('profile')}
        />
      );
    }
    if (screen === 'personal-information') {
      return (
        <PersonalInformationScreen
          onBack={() => navigate('profile', true)}
          onEditPhoto={() => openAction('Profile photo')}
          onSave={() => navigate('profile')}
        />
      );
    }
    if (screen === 'notifications') {
      return (
        <NotificationsScreen
          onBack={() => navigate(notificationReturn, true)}
        />
      );
    }
    if (screen === 'account-settings') {
      return (
        <AccountSettingsScreen
          onBack={() => navigate('profile', true)}
          onOpenItem={title => openAction(title)}
          onDeleteAccount={() =>
            Alert.alert(
              'Delete local data?',
              'This clears profile details, favorites, drafts, plans, and settings on this device. No online account is connected.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => {
                    void (async () => {
                      try {
                        await clearAuthToken();
                        await clearLocalData();
                        setSelectedRole(null);
                        navigate('welcome');
                      } catch {
                        Alert.alert(
                          'Unable to delete data',
                          'Please try again.',
                        );
                      }
                    })();
                  },
                },
              ],
            )
          }
        />
      );
    }
    return (
      <WelcomeScreen
        onContinueWithApple={() => openAction('Authentication')}
        onContinueWithEmail={() => openAction('Authentication')}
        onGetStarted={() => navigate('role-selection')}
        onLogin={() => openAction('Authentication')}
      />
    );
  };
  return (
    <PageTransition
      routeKey={
        action
          ? `action:${action.title}:${action.planId ?? ''}`
          : `${screen}:${
              screen === 'coach-detail'
                ? coachId
                : screen === 'group-session-detail'
                ? sessionId
                : screen === 'chat'
                ? thread
                : ''
            }`
      }
      direction={direction}
    >
      {renderScreen()}
    </PageTransition>
  );
}

export default App;
