export type UserRole = 'student' | 'teacher' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResult {
  user: AuthUser;
  token: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export function dashboardPathForRole(role: UserRole): string {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'teacher') return '/teacher/dashboard';
  return '/student/dashboard';
}

export function profilePathForRole(role: UserRole): string {
  if (role === 'admin') return '/admin/settings';
  if (role === 'teacher') return '/teacher/profile';
  return '/student/profile';
}

export function settingsPathForRole(role: UserRole): string {
  if (role === 'admin') return '/admin/settings';
  if (role === 'teacher') return '/teacher/settings';
  return '/student/settings';
}
