import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, shadows } from '../../../theme/tokens';

export interface RatingSubmission {
  lessonId: string;
  rating: number;
  comment: string | null;
}

interface RatingDialogProps {
  visible: boolean;
  lessonId: string;
  coachName: string;
  submitting?: boolean;
  onSubmit: (submission: RatingSubmission) => void;
  onSkip: (lessonId: string) => void;
}

const ratings = [1, 2, 3, 4, 5] as const;

export function RatingDialog({
  visible,
  lessonId,
  coachName,
  submitting = false,
  onSubmit,
  onSkip,
}: RatingDialogProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');

  useEffect(() => {
    setRating(null);
    setComment('');
  }, [lessonId, visible]);

  const submit = () => {
    if (rating === null || submitting) {
      return;
    }
    const trimmedComment = comment.trim();
    onSubmit({
      lessonId,
      rating,
      comment: trimmedComment || null,
    });
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={() => onSkip(lessonId)}
      transparent
      visible={visible}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end bg-black/40"
      >
        <View
          accessibilityViewIsModal
          className="rounded-t-[24px] bg-surface px-5 pb-8 pt-3"
          style={shadows.card}
        >
          <View className="mb-5 h-1 w-10 self-center rounded-full bg-border" />
          <View className="items-center">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-primary-soft">
              <MaterialCommunityIcons
                color={colors.primary}
                name="star-outline"
                size={25}
              />
            </View>
            <Text className="mt-3 text-xl font-bold text-text-brand">
              How was your session?
            </Text>
            <Text className="mt-1 text-center text-sm leading-5 text-text-secondary">
              Share your experience with {coachName}. Your feedback helps the
              Whale community.
            </Text>
          </View>

          <View
            accessibilityLabel="Session rating"
            className="my-5 flex-row justify-center gap-2"
          >
            {ratings.map(value => {
              const selected = rating !== null && value <= rating;
              return (
                <Pressable
                  accessibilityLabel={`${value} star${value === 1 ? '' : 's'}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: rating === value }}
                  className="h-11 w-11 items-center justify-center"
                  disabled={submitting}
                  key={value}
                  onPress={() => setRating(value)}
                >
                  <MaterialCommunityIcons
                    color={selected ? colors.rating : colors.border}
                    name={selected ? 'star' : 'star-outline'}
                    size={34}
                  />
                </Pressable>
              );
            })}
          </View>

          <TextInput
            accessibilityLabel="Review comment"
            className="min-h-[104px] rounded-md border border-border bg-background px-4 py-3 text-sm text-text-primary"
            editable={!submitting}
            maxLength={2000}
            multiline
            onChangeText={setComment}
            placeholder="Add a comment (optional)"
            placeholderTextColor={colors.textSubtle}
            textAlignVertical="top"
            value={comment}
          />
          <Text className="mt-1 text-right text-xs text-text-muted">
            {comment.length}/2000
          </Text>

          <View className="mt-4 flex-row gap-3">
            <Pressable
              accessibilityLabel="Skip rating"
              accessibilityRole="button"
              className="min-h-11 flex-1 items-center justify-center rounded-md border border-border bg-surface px-4"
              disabled={submitting}
              onPress={() => onSkip(lessonId)}
              style={({ pressed }) => ({
                opacity: submitting ? 0.4 : pressed ? 0.75 : 1,
              })}
            >
              <Text className="text-sm font-semibold text-text-brand">
                Skip review
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Submit rating"
              accessibilityRole="button"
              accessibilityState={{
                disabled: rating === null || submitting,
              }}
              className="min-h-11 flex-1 items-center justify-center rounded-md bg-primary px-4"
              disabled={rating === null || submitting}
              onPress={submit}
              style={({ pressed }) => ({
                opacity:
                  rating === null || submitting ? 0.4 : pressed ? 0.82 : 1,
              })}
            >
              <Text className="text-sm font-semibold text-white">
                {submitting ? 'Submitting…' : 'Submit review'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
