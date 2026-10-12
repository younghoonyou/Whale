import api, { setAuthToken, clearAuthToken } from '../utils/api';

export type UserRole = 'learner' | 'coach';

export interface SessionUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  coachStatus: string;
  isActive: boolean;
}

interface SessionUserPayload {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  coach_status: string;
  is_active: boolean;
}

interface AuthSessionPayload {
  token: string;
  token_type: 'bearer';
  expires_in: number;
  user: SessionUserPayload;
}

export interface AuthSession {
  token: string;
  expiresIn: number;
  user: SessionUser;
}

function mapUser(payload: SessionUserPayload): SessionUser {
  return {
    id: payload.id,
    email: payload.email,
    firstName: payload.first_name,
    lastName: payload.last_name,
    role: payload.role,
    coachStatus: payload.coach_status,
    isActive: payload.is_active,
  };
}

function mapSession(payload: AuthSessionPayload): AuthSession {
  return {
    token: payload.token,
    expiresIn: payload.expires_in,
    user: mapUser(payload.user),
  };
}

export async function loginWithPassword(
  email: string,
  password: string,
): Promise<AuthSession> {
  const { data } = await api.post<AuthSessionPayload>('/auth/login', {
    email: email.trim(),
    password,
  });
  const session = mapSession(data);
  await setAuthToken(session.token);
  return session;
}

export async function loginWithSocial(
  provider: 'google' | 'apple',
  identityToken: string,
): Promise<AuthSession> {
  const { data } = await api.post<AuthSessionPayload>('/auth/social', {
    provider,
    identity_token: identityToken,
  });
  const session = mapSession(data);
  await setAuthToken(session.token);
  return session;
}

export async function getCurrentUser(): Promise<SessionUser> {
  const { data } = await api.get<SessionUserPayload>('/auth/me');
  return mapUser(data);
}

export async function logout(): Promise<void> {
  try {
    await api.post('/auth/logout');
  } finally {
    await clearAuthToken();
  }
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === 'object' &&
    'response' in error &&
    error.response &&
    typeof error.response === 'object' &&
    'data' in error.response &&
    error.response.data &&
    typeof error.response.data === 'object' &&
    'error' in error.response.data &&
    error.response.data.error &&
    typeof error.response.data.error === 'object' &&
    'message' in error.response.data.error &&
    typeof error.response.data.error.message === 'string'
  ) {
    return error.response.data.error.message;
  }
  return fallback;
}
