import type {
  CoachSummary,
  GroupSessionSummary,
} from '../features/explore/types';
export const featuredCoaches: CoachSummary[] = [
  {
    id: 'marcus-vance',
    name: 'Marcus Vance',
    description: 'Professional Tennis Coach • 8 yrs exp',
    rating: 4.9,
    distanceKm: 2.4,
    hourlyRate: 65,
    image: require('../assets/images/marcus-vance.png'),
    badge: 'VERIFIED',
  },
  {
    id: 'elena-rostova',
    name: 'Elena Rostova',
    description: 'NCAA D1 Player • 3 yrs exp',
    rating: 5,
    distanceKm: 4.1,
    hourlyRate: 45,
    image: require('../assets/images/elena-rostova.png'),
    badge: 'NEW',
  },
];

export const topRatedCoaches: CoachSummary[] = [
  {
    id: 'david-chen',
    name: 'David Chen',
    description: 'ATP Certified • 12 yrs exp',
    rating: 4.9,
    distanceKm: 5.5,
    hourlyRate: 80,
    image: require('../assets/images/david-chen.png'),
    badge: 'VERIFIED',
  },
  {
    id: 'sarah-jenkins',
    name: 'Sarah Jenkins',
    description: 'Former Pro • 5 yrs exp',
    rating: 4.8,
    distanceKm: 8.2,
    hourlyRate: 55,
    image: require('../assets/images/sarah-jenkins.png'),
  },
];

export const groupSessions: GroupSessionSummary[] = [
  {
    id: 'intermediate-tennis-drills',
    title: 'Intermediate Tennis Drills',
    coachName: 'Marcus Vance',
    schedule: 'Sat, 10:00 AM',
    pricePerPerson: 45,
    seatsLeft: 3,
    image: require('../assets/images/elena-rostova.png'),
  },
  {
    id: 'pickleball-beginners',
    title: 'Pickleball for Beginners',
    coachName: 'Sarah Jenkins',
    schedule: 'Sun, 2:00 PM',
    pricePerPerson: 35,
    seatsLeft: 8,
    image: require('../assets/images/marcus-vance.png'),
  },
];

export const coaches = [...featuredCoaches, ...topRatedCoaches];
