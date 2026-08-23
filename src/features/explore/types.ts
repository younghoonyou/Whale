import type { ImageSourcePropType } from 'react-native';

export interface CoachSummary {
  id: string;
  name: string;
  description: string;
  rating: number;
  distanceKm: number;
  hourlyRate: number;
  image: ImageSourcePropType;
  badge?: 'VERIFIED' | 'NEW';
}

export interface GroupSessionSummary {
  id: string;
  title: string;
  coachName: string;
  schedule: string;
  pricePerPerson: number;
  seatsLeft: number;
  image: ImageSourcePropType;
}
