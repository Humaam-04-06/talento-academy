import { apiRequest, authHeaders } from '@/services/api';

export interface AssignmentSubmissionSummary {
  id?: string;
  content: string;
  status: string;
  score?: number;
  feedback?: string;
  createdAt?: string;
  gradedAt?: string;
}

export interface AssignmentRecord {
  _id?: string;
  id?: string;
  title: string;
  instructions: string;
  status: string;
  dueAt?: string;
  createdAt?: string;
  course?: { _id?: string; title?: string } | string;
  batch?: { _id?: string; name?: string; status?: string } | string;
  submission?: AssignmentSubmissionSummary | null;
}

export interface SubmissionRecord {
  _id?: string;
  id?: string;
  content: string;
  status: string;
  score?: number;
  feedback?: string;
  student?: { name?: string; email?: string } | string;
  createdAt?: string;
  gradedAt?: string;
}

export function recordId(item: { id?: string; _id?: string }): string {
  return item.id ?? item._id ?? '';
}

export async function fetchAssignments(token?: string | null) {
  return apiRequest<AssignmentRecord[]>('/api/assignments', { headers: authHeaders(token) });
}

export async function createAssignment(
  payload: { courseId: string; title: string; instructions: string; batchId: string; dueAt?: string },
  token?: string | null
) {
  return apiRequest<AssignmentRecord>('/api/assignments', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function fetchSubmissions(assignmentId: string, token?: string | null) {
  return apiRequest<SubmissionRecord[]>(`/api/assignments/${assignmentId}/submissions`, {
    headers: authHeaders(token),
  });
}

export async function submitAssignment(
  assignmentId: string,
  payload: { content: string },
  token?: string | null
) {
  return apiRequest(`/api/assignments/${assignmentId}/submissions`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function gradeSubmission(
  submissionId: string,
  payload: { score: number; feedback?: string },
  token?: string | null
) {
  return apiRequest(`/api/assignments/submissions/${submissionId}/grade`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}
