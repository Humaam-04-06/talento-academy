import { apiRequest, authHeaders } from '@/services/api';

export interface BatchRecord {
  _id?: string;
  id?: string;
  name: string;
  status: string;
  capacity?: number;
  enrolledStudents?: string[];
  schedule?: {
    startDate?: string;
    endDate?: string;
    days?: string[];
    timeSlot?: string;
    timezone?: string;
  };
  course?: { _id?: string; title?: string; status?: string; admissionDeadline?: string; duration?: string; level?: string } | string;
  teachers?: Array<{ name?: string; email?: string }>;
  createdAt?: string;
}

export async function fetchBatches(token?: string | null) {
  return apiRequest<BatchRecord[]>('/api/batches', { headers: authHeaders(token) });
}

export async function createBatch(
  payload: {
    courseId: string;
    name: string;
    capacity?: number;
    startDate: string;
    endDate: string;
    timeSlot?: string;
    days?: string[];
    teacherIds?: string[];
  },
  token?: string | null
) {
  return apiRequest<BatchRecord>('/api/batches', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      ...payload,
      teacherIds: payload.teacherIds?.length ? payload.teacherIds : undefined,
      schedule: {
        startDate: payload.startDate,
        endDate: payload.endDate,
        timeSlot: payload.timeSlot,
        days: payload.days,
      },
    }),
  });
}

export async function updateBatch(
  batchId: string,
  payload: {
    courseId?: string;
    name?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
    timeSlot?: string;
    days?: string[];
  },
  token?: string | null
) {
  return apiRequest<BatchRecord>(`/api/batches/${batchId}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({
      ...payload,
      schedule: {
        startDate: payload.startDate,
        endDate: payload.endDate,
        timeSlot: payload.timeSlot,
        days: payload.days,
      },
    }),
  });
}
