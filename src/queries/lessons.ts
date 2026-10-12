import { useInfiniteQuery } from '@tanstack/react-query';

import {
  listLessons,
  type LessonListScope,
  type LessonTimeframe,
} from '../api/lessons';

export function lessonListKey(
  scope: LessonListScope,
  timeframe: LessonTimeframe,
) {
  return ['lessons', scope, timeframe] as const;
}

export function useInfiniteLessons(
  scope: LessonListScope,
  timeframe: LessonTimeframe,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: lessonListKey(scope, timeframe),
    queryFn: ({ pageParam }) =>
      listLessons({
        scope,
        timeframe,
        cursor: pageParam,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: lastPage =>
      lastPage.hasMore ? lastPage.nextCursor : undefined,
    enabled,
  });
}
