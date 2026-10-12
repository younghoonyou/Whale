export interface Plan {
  id: string;
  title: string;
  date: string;
  notes: string;
}

export interface LessonReviewPrompt {
  lessonId: string;
  coachName: string;
}

export type LessonType = 'individual' | 'group' | 'private';

export type LessonState =
  | 'pending_confirmation'
  | 'pending_minimum'
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface CoachLesson {
  id: string;
  coachId: string;
  lessonType: LessonType;
  startsAt: string;
  endsAt: string;
  location: string;
  priceAmountMinor: number;
  currency: string;
  seatCapacity: number | null;
  state: LessonState;
  createdAt: string;
}
