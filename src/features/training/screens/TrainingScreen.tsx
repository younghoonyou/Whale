import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { AppButton } from '../../../components/common/AppButton';
import { EmptyState } from '../../../components/common/EmptyState';
import { SegmentedControl } from '../../../components/common/SegmentedControl';
import {
  LearnerTabBar,
  type LearnerTab,
} from '../../../components/navigation/LearnerTabBar';
import { TopAppBar } from '../../../components/navigation/TopAppBar';
import { useLocalState } from '../../../state/LocalData';
import { coaches } from '../../../state/catalog';
import { colors, shadows } from '../../../theme/tokens';
import { useInfiniteLessons } from '../../../queries/lessons';
import type { LessonSummary } from '../../../api/lessons';
import {
  RatingDialog,
  type RatingSubmission,
} from '../components/RatingDialog';
import type { CoachLesson, LessonReviewPrompt, Plan } from '../types';

type TrainingSection = 'Upcoming' | 'History' | 'My Lessons';
type UserRole = 'coach' | 'learner';
type TrainingRow =
  | { type: 'lesson'; lesson: CoachLesson }
  | { type: 'plan'; plan: Plan };

interface TrainingScreenProps {
  userRole: UserRole;
  initialSection?: TrainingSection;
  onSelectTab: (tab: LearnerTab) => void;
  onSearch: () => void;
  onNotifications: () => void;
  onReschedule: (id: string) => void;
  onMessage: () => void;
  onScheduleNext: () => void;
  onCreateLesson: () => void;
  reviewPrompt?: LessonReviewPrompt;
  ratingSubmitting?: boolean;
  onSubmitRating?: (submission: RatingSubmission) => void;
  onSkipRating?: (lessonId: string) => void;
}
export function TrainingScreen({
  userRole,
  initialSection,
  onSelectTab,
  onSearch,
  onNotifications,
  onReschedule,
  onScheduleNext,
  onCreateLesson,
  reviewPrompt,
  ratingSubmitting,
  onSubmitRating,
  onSkipRating,
}: TrainingScreenProps) {
  const [section, setSection] = useState<TrainingSection>(
    initialSection ?? 'Upcoming',
  );
  const [plans, setPlans] = useLocalState<Plan[]>('plans', []);
  const [coachLessons] = useLocalState<CoachLesson[]>('coach-lessons', []);
  const createdQuery = useInfiniteLessons(
    'created',
    'all',
    userRole === 'coach',
  );
  const apiLessons = useMemo(
    () => createdQuery.data?.pages.flatMap(page => page.items) ?? [],
    [createdQuery.data],
  );
  const sectionOptions: readonly TrainingSection[] =
    userRole === 'coach'
      ? ['Upcoming', 'History', 'My Lessons']
      : ['Upcoming', 'History'];
  const visible = plans
    .filter(
      plan =>
        new Date(plan.date.replace(' ', 'T')) >= new Date() ===
        (section === 'Upcoming'),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const createdLessons = useMemo(() => {
    const localCards = [...coachLessons].sort((a, b) =>
      a.startsAt.localeCompare(b.startsAt),
    );
    const localIds = new Set(localCards.map(item => item.id));
    const remoteCards = apiLessons
      .filter(item => !localIds.has(item.id))
      .map(toCoachLesson);
    return [...localCards, ...remoteCards];
  }, [apiLessons, coachLessons]);
  const showCreatedEmpty =
    section === 'My Lessons' &&
    !createdQuery.isPending &&
    !createdLessons.length;
  const showPlanEmpty = section !== 'My Lessons' && !visible.length;
  const rows: TrainingRow[] =
    showCreatedEmpty || showPlanEmpty
      ? []
      : section === 'My Lessons'
      ? createdLessons.map(lesson => ({ type: 'lesson', lesson }))
      : visible.map(plan => ({ type: 'plan', plan }));
  const emptyState = showCreatedEmpty ? (
    <EmptyState
      actionLabel="Create lesson"
      description="Lessons you create for learners will appear here."
      icon="calendar-plus"
      onAction={onCreateLesson}
      title="No lessons created"
    />
  ) : showPlanEmpty ? (
    <EmptyState
      actionLabel={section === 'Upcoming' ? 'Find a coach' : undefined}
      description={
        section === 'Upcoming'
          ? 'Your next training plan will appear here once you schedule time with a coach.'
          : 'Completed and past training plans will appear here.'
      }
      icon={section === 'Upcoming' ? 'calendar-blank-outline' : 'history'}
      onAction={
        section === 'Upcoming' ? () => onSelectTab('explore') : undefined
      }
      title={
        section === 'Upcoming' ? 'No upcoming sessions' : 'No training history'
      }
    />
  ) : undefined;

  return (
    <View className="flex-1 bg-background">
      <TopAppBar
        title="Training"
        onSearch={onSearch}
        onNotifications={onNotifications}
      />
      <FlatList
        contentContainerClassName="items-center px-5 pb-10 pt-3"
        data={rows}
        keyExtractor={item =>
          item.type === 'lesson' ? item.lesson.id : item.plan.id
        }
        onEndReached={() => {
          if (
            section === 'My Lessons' &&
            createdQuery.hasNextPage &&
            !createdQuery.isFetchingNextPage
          ) {
            void createdQuery.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View className="w-full max-w-content gap-5 pb-5">
            <SegmentedControl
              options={sectionOptions}
              value={section}
              onChange={setSection}
            />
            {section !== 'My Lessons' ? (
              <View className="flex-row items-start gap-2 rounded-md bg-primary-soft p-3">
                <MaterialCommunityIcons
                  color={colors.primary}
                  name="information-outline"
                  size={18}
                />
                <Text className="min-w-0 flex-1 text-xs leading-5 text-text-secondary">
                  Personal plans are saved on this device and are not confirmed
                  bookings.
                </Text>
              </View>
            ) : null}
            {section === 'My Lessons' && createdQuery.isPending ? (
              <ActivityIndicator color={colors.primary} />
            ) : null}
          </View>
        }
        ListEmptyComponent={emptyState}
        ListFooterComponent={
          <View className="w-full max-w-content gap-4 pt-4">
            {section === 'My Lessons' && createdQuery.isFetchingNextPage ? (
              <ActivityIndicator color={colors.primary} />
            ) : null}
            {section === 'Upcoming' && visible.length ? (
              <AppButton
                icon="calendar-plus"
                label="Schedule next session"
                onPress={onScheduleNext}
              />
            ) : section === 'My Lessons' && createdLessons.length ? (
              <AppButton
                icon="plus"
                label="Create new lesson"
                onPress={onCreateLesson}
              />
            ) : null}
          </View>
        }
        renderItem={({ item }) =>
          item.type === 'lesson' ? (
            <View className="w-full max-w-content pb-4">
              <CoachLessonCard lesson={item.lesson} />
            </View>
          ) : (
            <View className="w-full max-w-content pb-4">
              <TrainingPlanCard
                onDelete={() =>
                  Alert.alert('Delete plan?', item.plan.title, [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () =>
                        setPlans(current =>
                          current.filter(plan => plan.id !== item.plan.id),
                        ),
                    },
                  ])
                }
                onReschedule={() => onReschedule(item.plan.id)}
                plan={item.plan}
              />
            </View>
          )
        }
        showsVerticalScrollIndicator={false}
      />
      <LearnerTabBar activeTab="training" onSelectTab={onSelectTab} />
      {reviewPrompt && onSubmitRating && onSkipRating ? (
        <RatingDialog
          coachName={reviewPrompt.coachName}
          lessonId={reviewPrompt.lessonId}
          onSkip={onSkipRating}
          onSubmit={onSubmitRating}
          submitting={ratingSubmitting}
          visible
        />
      ) : null}
    </View>
  );
}

function toCoachLesson(lesson: LessonSummary): CoachLesson {
  return {
    id: lesson.id,
    coachId: lesson.coachId,
    lessonType: lesson.lessonType === 'private' ? 'individual' : lesson.lessonType,
    startsAt: lesson.startsAt,
    endsAt: lesson.endsAt,
    location: lesson.location,
    priceAmountMinor: lesson.priceAmountMinor,
    currency: lesson.currency,
    seatCapacity:
      lesson.lessonType === 'group' ? lesson.maxParticipants : null,
    state: lesson.state,
    createdAt: lesson.createdAt,
  };
}

function TrainingPlanCard({
  plan,
  onReschedule,
  onDelete,
}: {
  plan: Plan;
  onReschedule: () => void;
  onDelete: () => void;
}) {
  const coach = coaches.find(item => plan.title.includes(item.name));
  const date = new Date(plan.date.replace(' ', 'T'));
  const dateLabel = Number.isFinite(date.getTime())
    ? date.toLocaleDateString([], {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })
    : plan.date;
  const timeLabel = Number.isFinite(date.getTime())
    ? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : '';

  return (
    <View
      className="overflow-hidden rounded-lg border border-border bg-surface"
      style={shadows.card}
    >
      <View className="flex-row items-start gap-3 p-4">
        {coach ? (
          <Image
            accessibilityLabel={coach.name}
            className="h-12 w-12 rounded-full"
            source={coach.image}
          />
        ) : (
          <View className="h-12 w-12 items-center justify-center rounded-full bg-primary-soft">
            <MaterialCommunityIcons
              color={colors.primary}
              name="whistle-outline"
              size={22}
            />
          </View>
        )}
        <View className="min-w-0 flex-1">
          <View className="flex-row items-start justify-between gap-2">
            <View className="min-w-0 flex-1">
              <Text
                className="text-base font-bold leading-6 text-text-brand"
                numberOfLines={2}
              >
                {plan.title}
              </Text>
              <Text className="mt-0.5 text-xs text-text-secondary">
                {coach?.sport ?? 'Training'} · Personal plan
              </Text>
            </View>
            <View className="rounded-full bg-primary-soft px-2.5 py-1">
              <Text className="text-[10px] font-bold text-text-brand">
                PLANNED
              </Text>
            </View>
          </View>

          <View className="mt-4 gap-2">
            <InfoLine
              icon="calendar-blank-outline"
              value={`${dateLabel}${timeLabel ? ` · ${timeLabel}` : ''}`}
            />
            {plan.notes ? (
              <InfoLine icon="note-text-outline" value={plan.notes} />
            ) : null}
          </View>
        </View>
      </View>
      <View className="flex-row items-center border-t border-divider px-4 py-3">
        <Pressable
          accessibilityLabel="Reschedule plan"
          accessibilityRole="button"
          className="min-h-11 flex-1 flex-row items-center justify-center gap-2 rounded-md bg-primary-soft px-4"
          onPress={onReschedule}
        >
          <MaterialCommunityIcons
            color={colors.primary}
            name="calendar-edit"
            size={18}
          />
          <Text className="text-sm font-semibold text-text-brand">
            Reschedule
          </Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Delete plan"
          accessibilityRole="button"
          className="ml-2 h-11 w-11 items-center justify-center rounded-md"
          onPress={onDelete}
        >
          <MaterialCommunityIcons
            color={colors.alert}
            name="trash-can-outline"
            size={20}
          />
        </Pressable>
      </View>
    </View>
  );
}

function CoachLessonCard({ lesson }: { lesson: CoachLesson }) {
  const startsAt = new Date(lesson.startsAt);
  const endsAt = new Date(lesson.endsAt);
  const dateLabel = startsAt.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const startTime = startsAt.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const endTime = endsAt.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const price = new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: lesson.currency,
  }).format(lesson.priceAmountMinor / 100);
  const stateLabel = lesson.state.replaceAll('_', ' ').toUpperCase();

  return (
    <View
      className="overflow-hidden rounded-lg border border-border bg-surface"
      style={shadows.card}
    >
      <View className="gap-4 p-4">
        <View className="flex-row items-start gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-primary-soft">
            <MaterialCommunityIcons
              color={colors.primary}
              name={lesson.lessonType === 'group' ? 'account-group' : 'account'}
              size={22}
            />
          </View>
          <View className="min-w-0 flex-1">
            <View className="flex-row items-start justify-between gap-2">
              <View className="min-w-0 flex-1">
                <Text className="text-base font-bold capitalize text-text-brand">
                  {lesson.lessonType === 'group' ? 'Group lesson' : 'Private lesson'}
                </Text>
                <Text className="mt-0.5 text-xs text-text-secondary">
                  {lesson.lessonType === 'group'
                    ? `${lesson.seatCapacity} seats · ${price} per learner`
                    : price}
                </Text>
              </View>
              <View className="rounded-full bg-primary-soft px-2.5 py-1">
                <Text className="text-[10px] font-bold text-text-brand">
                  {stateLabel}
                </Text>
              </View>
            </View>
          </View>
        </View>
        <View className="gap-2">
          <InfoLine
            icon="calendar-blank-outline"
            value={`${dateLabel} · ${startTime}–${endTime}`}
          />
          <InfoLine icon="map-marker-outline" value={lesson.location} />
        </View>
      </View>
    </View>
  );
}

function InfoLine({ icon, value }: { icon: string; value: string }) {
  return (
    <View className="flex-row items-start gap-2">
      <MaterialCommunityIcons color={colors.textSubtle} name={icon} size={16} />
      <Text
        className="min-w-0 flex-1 text-sm leading-5 text-text-secondary"
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  );
}
