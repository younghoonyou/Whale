import api from '../utils/api';
import type { LessonState, LessonType } from '../../features/training/types';

export interface LessonSummary {
  id: string;
  coachId: string;
  lessonType: LessonType;
  title: string;
  description: string;
  location: string;
  priceAmountMinor: number;
  currency: string;
  minParticipants: number;
  maxParticipants: number;
  startsAt: string;
  endsAt: string;
  state: LessonState;
  createdAt: string;
}

export interface LessonPage {
  items: LessonSummary[];
  nextCursor: string | null;
  hasMore: boolean;
  limit: number;
}

interface LessonSummaryPayload {
  id: string;
  coach_id: string;
  lesson_type: 'private' | 'group';
  title: string;
  description: string;
  location: string;
  price_amount_minor: number;
  currency: string;
  min_participants: number;
  max_participants: number;
  starts_at: string;
  ends_at: string;
  state: LessonState;
  created_at: string;
}

interface LessonPagePayload {
  items: LessonSummaryPayload[];
  next_cursor: string | null;
  has_more: boolean;
  limit: number;
}

export type LessonListScope = 'booked' | 'created';
export type LessonTimeframe = 'upcoming' | 'history' | 'all';

function mapLesson(payload: LessonSummaryPayload): LessonSummary {
  return {
    id: payload.id,
    coachId: payload.coach_id,
    lessonType: payload.lesson_type === 'private' ? 'individual' : 'group',
    title: payload.title,
    description: payload.description,
    location: payload.location,
    priceAmountMinor: payload.price_amount_minor,
    currency: payload.currency,
    minParticipants: payload.min_participants,
    maxParticipants: payload.max_participants,
    startsAt: payload.starts_at,
    endsAt: payload.ends_at,
    state: payload.state,
    createdAt: payload.created_at,
  };
}

export async function listLessons(params: {
  scope: LessonListScope;
  timeframe: LessonTimeframe;
  limit?: number;
  cursor?: string | null;
}): Promise<LessonPage> {
  const { data } = await api.get<LessonPagePayload>('/lessons', {
    params: {
      scope: params.scope,
      timeframe: params.timeframe,
      limit: params.limit ?? 20,
      cursor: params.cursor ?? undefined,
    },
  });
  return {
    items: data.items.map(mapLesson),
    nextCursor: data.next_cursor,
    hasMore: data.has_more,
    limit: data.limit,
  };
}
