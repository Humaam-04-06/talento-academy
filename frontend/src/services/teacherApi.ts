import { apiRequest, authHeaders } from '@/services/api';

export interface TeacherRecord {
  id: string;
  name: string;
  email: string;
  status: string;
  createdAt?: string;
  profile?: {
    bio?: string;
    phone?: string;
    expertise?: string[];
    profilePhoto?: string;
    availability?: string;
  } | null;
  assignments?: Array<{
    id?: string;
    _id?: string;
    course?: { _id?: string; id?: string; title?: string } | string;
  }>;
}

export interface TeacherInviteResult {
  invitationId: string;
  invitationToken: string;
  expiresAt: string;
  teacher: { id: string; name: string; email: string };
}

export async function fetchTeachers(token?: string | null) {
  return apiRequest<TeacherRecord[]>('/api/teachers', { headers: authHeaders(token) });
}

export async function inviteTeacher(
  payload: { name: string; email: string; bio?: string },
  token?: string | null
) {
  return apiRequest<TeacherInviteResult>('/api/auth/teachers/invite', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function assignTeacher(
  payload: { teacherId: string; courseId: string; batchId?: string },
  token?: string | null
) {
  return apiRequest('/api/course-assignments', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function fetchMyTeacherProfile(token?: string | null) {
  return apiRequest<{
    name: string;
    email: string;
    status?: string;
    createdAt?: string;
    profile?: {
      bio?: string;
      phone?: string;
      expertise?: string[];
      availability?: string;
      profilePhoto?: string;
    };
  }>('/api/teachers/me', { headers: authHeaders(token) });
}

export async function updateMyTeacherProfile(
  payload: {
    name?: string;
    bio?: string;
    phone?: string;
    expertise?: string;
    availability?: string;
    profilePhoto?: string;
  },
  token?: string | null
) {
  return apiRequest('/api/teachers/me', {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function fetchMyTeacherCourses(token?: string | null) {
  return apiRequest<
    Array<{
      _id?: string;
      id?: string;
      title: string;
      category?: string;
      level?: string;
      duration?: string;
      status?: string;
      createdAt?: string;
    }>
  >('/api/teachers/me/courses', { headers: authHeaders(token) });
}

export async function fetchMyTeacherBatches(token?: string | null) {
  return apiRequest<
    Array<{
      _id?: string;
      name: string;
      status: string;
      enrolledStudents?: string[];
      schedule?: { startDate?: string; endDate?: string; timeSlot?: string; days?: string[] };
      course?: { _id?: string; title?: string; duration?: string; level?: string } | string;
    }>
  >('/api/teachers/me/batches', { headers: authHeaders(token) });
}

export async function fetchMyTeacherStudents(token?: string | null) {
  return apiRequest<
    Array<{
      id: string;
      name: string;
      email: string;
      courses?: Array<{ id: string; title: string }>;
      batches?: Array<{ id?: string; name: string; course?: string }>;
    }>
  >('/api/teachers/me/students', { headers: authHeaders(token) });
}

export async function previewTeacherInvite(token: string) {
  return apiRequest<{ name: string; email: string; expiresAt: string }>(
    `/api/auth/teachers/invite?token=${encodeURIComponent(token)}`
  );
}

export async function acceptTeacherInvite(payload: { token: string; name: string; email: string; password: string }) {
  return apiRequest<{ user: { id: string; name: string; email: string; role: 'teacher'; createdAt: string }; token: string }>(
    '/api/auth/teachers/accept-invite',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}
