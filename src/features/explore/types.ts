import type { ImageSourcePropType } from 'react-native';

export interface CoachSummary {
  id: string;
  name: string;
  description: string;
  title: string;
  sport: 'Fitness' | 'Tennis' | 'Pickleball';
  rating: number;
  reviewCount: number;
  experienceYears: number;
  distanceKm: number;
  location: string;
  courtIncluded: boolean;
  hourlyRate: number;
  image: ImageSourcePropType;
  badge?: 'VERIFIED' | 'NEW';
  credential?: {
    issuer: string;
    name: string;
    status: 'verified';
  };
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
