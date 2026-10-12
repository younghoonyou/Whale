import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { AppButton } from '../../../components/common/AppButton';
import { FormField } from '../../../components/common/FormField';
import { SegmentedControl } from '../../../components/common/SegmentedControl';
import { TaskHeader } from '../../../components/navigation/TaskHeader';
import { useLocalState } from '../../../state/LocalData';
import { colors } from '../../../theme/tokens';
import type { CoachLesson, LessonType } from '../types';

const lessonTypeOptions = ['Individual', 'Group'] as const;
const durationOptions = ['60 min', '90 min', '120 min'] as const;

interface CreateLessonScreenProps {
  onBack: () => void;
  onCreated: () => void;
}

interface FormErrors {
  date?: string;
  time?: string;
  location?: string;
  price?: string;
  capacity?: string;
}

function tomorrowDate(): string {
  const value = new Date();
  value.setDate(value.getDate() + 1);
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${value.getFullYear()}-${month}-${day}`;
}

function priceToMinorUnits(value: string): number | null {
  const normalized = value.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return null;
  }
  const [dollars, cents = ''] = normalized.split('.');
  const amount = Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : null;
}

export function CreateLessonScreen({
  onBack,
  onCreated,
}: CreateLessonScreenProps) {
  const [, setLessons] = useLocalState<CoachLesson[]>('coach-lessons', []);
  const [lessonType, setLessonType] = useState<LessonType>('individual');
  const [date, setDate] = useState(tomorrowDate);
  const [time, setTime] = useState('09:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [capacity, setCapacity] = useState('4');
  const [errors, setErrors] = useState<FormErrors>({});

  const selectedType =
    lessonType === 'individual' ? 'Individual' : 'Group';
  const selectedDuration = `${durationMinutes} min` as
    | '60 min'
    | '90 min'
    | '120 min';
  const formDescription = useMemo(
    () =>
      lessonType === 'group'
        ? 'Set the time, price per learner, and available seats.'
        : 'Set the time, location, and price for this one-to-one lesson.',
    [lessonType],
  );

  const createLesson = () => {
    const nextErrors: FormErrors = {};
    const startsAt = new Date(`${date}T${time}:00`);
    const priceAmountMinor = priceToMinorUnits(price);
    const seatCapacity = Number(capacity);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(startsAt.getTime())) {
      nextErrors.date = 'Enter a valid date in YYYY-MM-DD format.';
    } else if (startsAt <= new Date()) {
      nextErrors.date = 'Choose a future date and time.';
    }
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      nextErrors.time = 'Enter a valid 24-hour time in HH:MM format.';
    }
    if (!location.trim()) {
      nextErrors.location = 'Enter a training location.';
    }
    if (priceAmountMinor === null) {
      nextErrors.price = 'Enter a valid price with up to two decimal places.';
    }
    if (
      lessonType === 'group' &&
      (!Number.isInteger(seatCapacity) || seatCapacity < 2)
    ) {
      nextErrors.capacity = 'Group lessons need at least 2 seats.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || priceAmountMinor === null) {
      return;
    }

    const endsAt = new Date(
      startsAt.getTime() + durationMinutes * 60 * 1000,
    );
    const createdAt = new Date().toISOString();
    const lesson: CoachLesson = {
      id: `${Date.now()}`,
      coachId: 'current-user',
      lessonType,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      location: location.trim(),
      priceAmountMinor,
      currency: 'CAD',
      seatCapacity: lessonType === 'group' ? seatCapacity : null,
      state: 'pending_confirmation',
      createdAt,
    };
    setLessons(current => [lesson, ...current]);
    onCreated();
  };

  return (
    <View className="flex-1 bg-background">
      <TaskHeader onBack={onBack} title="Create lesson" />
      <ScrollView
        contentContainerClassName="items-center px-5 pb-10 pt-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-content gap-6">
          <View className="gap-2">
            <Text
              accessibilityRole="header"
              className="text-2xl font-bold leading-8 text-text-brand"
            >
              New lesson
            </Text>
            <Text className="text-sm leading-5 text-text-secondary">
              {formDescription}
            </Text>
          </View>

          <View className="gap-3">
            <Text className="text-sm font-semibold text-text-primary">
              Lesson type
            </Text>
            <SegmentedControl
              onChange={value =>
                setLessonType(value === 'Group' ? 'group' : 'individual')
              }
              options={lessonTypeOptions}
              value={selectedType}
            />
          </View>

          <View className="gap-2">
            <FormField
              iconName="calendar-blank-outline"
              label="Date"
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              value={date}
            />
            <FieldError message={errors.date} />
          </View>

          <View className="gap-2">
            <FormField
              iconName="clock-outline"
              label="Start time"
              onChangeText={setTime}
              placeholder="HH:MM"
              value={time}
            />
            <FieldError message={errors.time} />
          </View>

          <View className="gap-3">
            <Text className="text-sm font-semibold text-text-primary">
              Duration
            </Text>
            <SegmentedControl
              onChange={value =>
                setDurationMinutes(Number(value.replace(' min', '')))
              }
              options={durationOptions}
              value={selectedDuration}
            />
          </View>

          <View className="gap-2">
            <FormField
              iconName="map-marker-outline"
              label="Training location"
              onChangeText={setLocation}
              placeholder="e.g. Burnaby Tennis Club"
              value={location}
            />
            <FieldError message={errors.location} />
          </View>

          <View className="gap-2">
            <FormField
              keyboardType="decimal-pad"
              label={
                lessonType === 'group'
                  ? 'Price per learner'
                  : 'Lesson price'
              }
              onChangeText={setPrice}
              placeholder="0.00"
              prefix="$"
              value={price}
            />
            <FieldError message={errors.price} />
          </View>

          {lessonType === 'group' ? (
            <View className="gap-2">
              <FormField
                keyboardType="number-pad"
                label="Seat capacity"
                onChangeText={setCapacity}
                placeholder="4"
                value={capacity}
              />
              <FieldError message={errors.capacity} />
            </View>
          ) : null}

          <View className="flex-row items-start gap-2 rounded-md bg-primary-soft p-3">
            <MaterialCommunityIcons
              color={colors.primary}
              name="information-outline"
              size={18}
            />
            <Text className="min-w-0 flex-1 text-xs leading-5 text-text-secondary">
              Court and facility fees are paid separately by the learner unless
              otherwise stated.
            </Text>
          </View>

          <AppButton
            icon="calendar-plus"
            label="Create lesson"
            onPress={createLesson}
          />
        </View>
      </ScrollView>
    </View>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <Text accessibilityRole="alert" className="text-sm text-alert">
      {message}
    </Text>
  ) : null;
}
