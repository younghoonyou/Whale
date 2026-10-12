import type { CoachSportId } from './certifications';

export type SessionDurationMinutes = 60 | 90 | 120;
export type CourtArrangement = 'coach_arranges' | 'learner_provides';

export interface SportOffering {
  sessionDurationMinutes: SessionDurationMinutes;
  courtArrangement: CourtArrangement;
  fee: string;
  location: string;
}

export type SportOfferings = Record<CoachSportId, SportOffering>;

export const sessionDurationOptions = ['60 min', '90 min', '120 min'] as const;

export const defaultSportOfferings: SportOfferings = {
  fitness: {
    sessionDurationMinutes: 60,
    courtArrangement: 'learner_provides',
    fee: '',
    location: '',
  },
  tennis: {
    sessionDurationMinutes: 60,
    courtArrangement: 'learner_provides',
    fee: '',
    location: '',
  },
  pickleball: {
    sessionDurationMinutes: 60,
    courtArrangement: 'learner_provides',
    fee: '',
    location: '',
  },
};

export function durationLabelToMinutes(
  label: (typeof sessionDurationOptions)[number],
): SessionDurationMinutes {
  return Number.parseInt(label, 10) as SessionDurationMinutes;
}
