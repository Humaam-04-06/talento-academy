import { apiRequest, authHeaders } from '@/services/api';

export interface EnrollmentRecord {
  _id?: string;
  id?: string;
  status: 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'DROPPED' | 'SUSPENDED';
  student?: { _id?: string; name?: string; email?: string } | string;
  createdAt?: string;
  course?: {
    _id?: string;
    title?: string;
    duration?: string;
    category?: string;
    level?: string;
    description?: string;
    status?: string;
  } | string;
  batch?: {
    _id?: string;
    name?: string;
    status?: string;
    schedule?: { startDate?: string; endDate?: string; timeSlot?: string; days?: string[] };
  } | string;
}

export async function fetchEnrollments(token?: string | null) {
  return apiRequest<EnrollmentRecord[]>('/api/enrollments', { headers: authHeaders(token) });
}

export async function fetchMyEnrollments(token?: string | null) {
  return apiRequest<EnrollmentRecord[]>('/api/enrollments/me', { headers: authHeaders(token) });
}

export async function createEnrollment(
  payload: { studentId: string; courseId: string; batchId?: string },
  token?: string | null
) {
  return apiRequest<EnrollmentRecord>('/api/enrollments', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function updateEnrollmentStatus(
  enrollmentId: string,
  status: EnrollmentRecord['status'],
  token?: string | null
) {
  return apiRequest<EnrollmentRecord>(`/api/enrollments/${enrollmentId}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ status }),
  });
}

export async function fetchStudents(token?: string | null) {
  return apiRequest<
    Array<{
      id: string;
      name: string;
      email: string;
      status: string;
      profile?: { city?: string; enrollmentStatus?: string; educationLevel?: string } | null;
    }>
  >('/api/students', { headers: authHeaders(token) });
}

export async function fetchMyStudentProfile(token?: string | null) {
  return apiRequest<{
    name: string;
    email: string;
    status?: string;
    createdAt?: string;
    profile?: {
      mobile?: string;
      city?: string;
      educationLevel?: string;
      institutionName?: string;
      passingYear?: number;
      learningGoal?: string;
      enrollmentStatus?: string;
      profilePhoto?: string;
      bio?: string;
      cnic?: string;
    } | null;
  }>('/api/students/me', { headers: authHeaders(token) });
}

export async function updateMyStudentProfile(
  payload: { name?: string; bio?: string; city?: string; mobile?: string; profilePhoto?: string },
  token?: string | null
) {
  return apiRequest('/api/students/me', {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function fetchMyStudentCourse(courseId: string, token?: string | null) {
  return apiRequest<{
    course: {
      _id?: string;
      title: string;
      description?: string;
      category?: string;
      level?: string;
      duration?: string;
      status?: string;
      outcomes?: string[];
      prerequisites?: string[];
      admissionDeadline?: string;
    };
    enrollment?: EnrollmentRecord | null;
    application?: { applicationId?: string; status?: string; createdAt?: string } | null;
    modules?: Array<{ _id?: string; title?: string; description?: string }>;
    lessons?: Array<{ _id?: string; module?: string; title?: string; content?: string }>;
    materials?: Array<{ _id?: string; lesson?: string; title?: string; url?: string; type?: string }>;
  }>(`/api/students/me/courses/${courseId}`, { headers: authHeaders(token) });
}
