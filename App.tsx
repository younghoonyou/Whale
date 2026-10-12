import { useEffect, useState } from 'react';
import { Alert, BackHandler, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { LearnerTab } from './src/components/navigation/LearnerTabBar';
import type { OnboardingRole } from './src/features/onboarding/components/RoleOptionCard';
import { CoachProfileSetupScreen } from './src/features/coach-application/screens/CoachProfileSetupScreen';
import { CertificateSubmissionScreen } from './src/features/coach-application/screens/CertificateSubmissionScreen';
import type { CoachSportId } from './src/features/coach-application/certifications';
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
import { LoginScreen } from './src/features/auth/screens/LoginScreen';
import { AccountSettingsScreen } from './src/features/profile/screens/AccountSettingsScreen';
import { MyReviewsScreen } from './src/features/profile/screens/MyReviewsScreen';
import { NotificationsScreen } from './src/features/profile/screens/NotificationsScreen';
import { PaymentMethodsScreen } from './src/features/profile/screens/PaymentMethodsScreen';
import { PersonalInformationScreen } from './src/features/profile/screens/PersonalInformationScreen';
import { ProfileScreen } from './src/features/profile/screens/ProfileScreen';
import { TrainingPreferencesScreen } from './src/features/profile/screens/TrainingPreferencesScreen';
import { TrainingScreen } from './src/features/training/screens/TrainingScreen';
import { CreateLessonScreen } from './src/features/training/screens/CreateLessonScreen';
import {
  LocalDataProvider,
  useLocalState,
  useClearLocalData,
} from './src/state/LocalData';
import { ActionScreen } from './src/features/actions/screens/ActionScreen';
import { coaches, groupSessions } from './src/state/catalog';
import { clearAuthToken, getAuthToken, setUnauthorizedHandler } from './src/utils/api';
import { getCurrentUser, logout as logoutRequest } from './src/api/auth';

import { AppLock, useAppLock } from './src/features/security/AppLock';
import { PasscodeScreen } from './src/features/security/PasscodeScreen';
import { SupportScreen } from './src/features/profile/screens/SupportScreen';
import { BlockedUsersScreen } from './src/features/profile/screens/BlockedUsersScreen';
import { PageTransition } from './src/components/navigation/PageTransition';
import './global.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
    },
  },
});

type AppScreen =
  | 'splash'
  | 'welcome'
  | 'login'
  | 'role-selection'
  | 'learner-personalization'
  | 'coach-profile-setup'
  | 'explore'
  | 'favorites'
  | 'training'
  | 'create-lesson'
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
    <QueryClientProvider client={queryClient}>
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
    </QueryClientProvider>
  );
}

function OnboardingFlow() {
  const { locked } = useAppLock();
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [supportReturn, setSupportReturn] = useState<string | null>(null);
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [selectedRole, setSelectedRole] = useState<OnboardingRole | null>(null);
  const [showCreatedLessons, setShowCreatedLessons] = useState(false);
  const [action, setAction] = useState<{
    title: string;
    planTitle?: string;
    planId?: string;
    certificateSport?: CoachSportId;
  } | null>(null);
  const [coachId, setCoachId] = useState(coaches[0].id);
  const [sessionId, setSessionId] = useState(groupSessions[0].id);
  const [thread, setThread] = useState('Daniel Park');
  const [returnScreen, setReturnScreen] = useState<AppScreen>('explore');
  const [coachSetupReturn, setCoachSetupReturn] =
    useState<AppScreen>('role-selection');
  const [groupReturn, setGroupReturn] = useState<AppScreen>('explore');
  const [notificationReturn, setNotificationReturn] =
    useState<AppScreen>('profile');
  const [location] = useLocalState('location', 'Burnaby, BC');
  const [personal] = useLocalState('personal', { fullName: 'Hoon Yu' });
  const clearLocalData = useClearLocalData();
  const openAction = (
    title: string,
    planTitle?: string,
    planId?: string,
    certificateSport?: CoachSportId,
  ) => {
    setDirection('forward');
    setSupportReturn(null);
    setAction({ title, planTitle, planId, certificateSport });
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
  const selectLearnerTab = (tab: LearnerTab) => {
    if (tab === 'training') {
      setShowCreatedLessons(false);
    }
    navigate(tab === 'favorite' ? 'favorites' : tab);
  };
  const logout = async () => {
    try {
      await logoutRequest();
      setSelectedRole(null);
      navigate('welcome');
    } catch {
      try {
        await clearAuthToken();
        setSelectedRole(null);
        navigate('welcome');
      } catch {
        Alert.alert('Unable to log out', 'Please try again.');
      }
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
    let cancelled = false;
    const timeout = setTimeout(() => {
      void (async () => {
        const token = await getAuthToken();
        if (token) {
          try {
            const user = await getCurrentUser();
            if (!cancelled) {
              setSelectedRole(user.role);
              setScreen('explore');
              return;
            }
          } catch {
            await clearAuthToken();
          }
        }
        if (!cancelled) {
          setScreen('welcome');
        }
      })();
    }, 1400);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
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
            : screen === 'create-lesson'
            ? 'training'
            : [
                'my-reviews',
                'payment-methods',
                'training-preferences',
                'personal-information',
                'account-settings',
              ].includes(screen)
            ? 'profile'
            : screen === 'role-selection' || screen === 'login'
            ? 'welcome'
            : screen === 'learner-personalization'
            ? 'role-selection'
            : screen === 'coach-profile-setup'
            ? coachSetupReturn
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
    coachSetupReturn,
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
    if (action?.title === 'Certificate upload') {
      return (
        <CertificateSubmissionScreen
          initialSport={action.certificateSport}
          onBack={closeAction}
        />
      );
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
    if (screen === 'login') {
      return (
        <LoginScreen
          onAuthenticated={user => {
            setSelectedRole(user.role);
            navigate('explore');
          }}
          onBack={() => navigate('welcome', true)}
          onCreateAccount={() => navigate('role-selection')}
        />
      );
    }
    if (screen === 'role-selection') {
      return (
        <RoleSelectionScreen
          selectedRole={selectedRole}
          onSelectRole={setSelectedRole}
          onContinue={() => {
            if (selectedRole === 'coach') {
              setCoachSetupReturn('role-selection');
              navigate('coach-profile-setup');
              return;
            }
            navigate('learner-personalization');
          }}
        />
      );
    }
    if (screen === 'learner-personalization') {
      return (
        <LearnerPersonalizationScreen
          onBack={() => navigate('role-selection')}
          onComplete={() => navigate('explore')}
        />
      );
    }
    if (screen === 'coach-profile-setup') {
      return (
        <CoachProfileSetupScreen
          onBack={() => navigate(coachSetupReturn, true)}
          onComplete={() => {
            setSelectedRole('coach');
            navigate('explore');
          }}
          onUploadCertificate={sport =>
            openAction('Certificate upload', undefined, undefined, sport)
          }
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
          initialSection={showCreatedLessons ? 'My Lessons' : 'Upcoming'}
          onCreateLesson={() => navigate('create-lesson')}
          onMessage={() => openChat()}
          onNotifications={notifications}
          onReschedule={id => openAction('Reschedule plan', undefined, id)}
          onScheduleNext={() => openAction('Schedule next session')}
          onSearch={search}
          onSelectTab={selectLearnerTab}
          userRole={selectedRole ?? 'learner'}
        />
      );
    }
    if (screen === 'create-lesson') {
      return (
        <CreateLessonScreen
          onBack={() => navigate('training', true)}
          onCreated={() => {
            setShowCreatedLessons(true);
            navigate('training');
          }}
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
          onBecomeCoach={() => {
            setCoachSetupReturn('profile');
            navigate('coach-profile-setup');
          }}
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
        onGetStarted={() => navigate('role-selection')}
        onLogin={() => navigate('login')}
      />
    );
  };
  return (
    <PageTransition
      routeKey={
        action
          ? `action:${action.title}:${action.planId ?? ''}:${
              action.certificateSport ?? ''
            }`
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
