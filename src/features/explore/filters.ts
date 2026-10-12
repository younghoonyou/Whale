export type CoachSportFilter = 'All' | 'Fitness' | 'Tennis' | 'Pickleball';

export interface CoachFilters {
  sport: CoachSportFilter;
  minRate: string;
  maxRate: string;
  maxDistance: string;
  courtIncludedOnly: boolean;
  groupEnabled: boolean;
}

export interface LegacyCoachFilters {
  rate?: string;
  distance?: string;
}

export const defaultCoachFilters: CoachFilters = {
  sport: 'All',
  minRate: '0',
  maxRate: '100',
  maxDistance: '25',
  courtIncludedOnly: false,
  groupEnabled: true,
};

export function normalizeCoachFilters(
  filters: Partial<CoachFilters> & LegacyCoachFilters,
): CoachFilters {
  return {
    sport: filters.sport ?? defaultCoachFilters.sport,
    minRate: filters.minRate ?? defaultCoachFilters.minRate,
    maxRate: filters.maxRate ?? filters.rate ?? defaultCoachFilters.maxRate,
    maxDistance:
      filters.maxDistance ??
      filters.distance ??
      defaultCoachFilters.maxDistance,
    courtIncludedOnly:
      filters.courtIncludedOnly ?? defaultCoachFilters.courtIncludedOnly,
    groupEnabled: filters.groupEnabled ?? defaultCoachFilters.groupEnabled,
  };
}
