export const API_BASE_URL = 'http://localhost:8000';
export const API_V1_PREFIX = '/api/v1';

export const MOCK_AUTH = {
  learnerEmail: 'learner@whale.dev',
  learnerPassword: 'WhaleLearner123!',
  coachEmail: 'coach@whale.dev',
  coachPassword: 'WhaleCoach123!',
  googleToken: 'mock:google:learner@whale.dev',
  appleToken: 'mock:apple:coach@whale.dev',
} as const;
