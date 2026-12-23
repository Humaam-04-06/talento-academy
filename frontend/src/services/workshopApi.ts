import { apiRequest, authHeaders } from '@/services/api';

export interface AdminWorkshop {
  id: string;
  title: string;
  description: string;
  format: 'online' | 'in-person' | 'hybrid';
  thumbnail?: string;
  isPublished?: boolean;
  status?: string;
  mentor?: { _id?: string; id?: string; name?: string } | string;
  schedule?: { startDate?: string; endDate?: string; timeSlot?: string; timezone?: string };
}

function normalizeWorkshop(item: AdminWorkshop & { _id?: string }): AdminWorkshop {
  return { ...item, id: item.id ?? item._id ?? '' };
}

export async function fetchAdminWorkshops(token?: string | null) {
  const data = await apiRequest<Array<AdminWorkshop & { _id?: string }>>('/api/workshops/admin', {
    headers: authHeaders(token),
  });
  return data.map(normalizeWorkshop);
}

export async function createAdminWorkshop(
  payload: {
    title: string;
    description: string;
    format: string;
    mentor: string;
    thumbnail?: string;
    schedule: { startDate: string; endDate?: string; timeSlot?: string; timezone?: string };
  },
  token?: string | null
) {
  const workshop = await apiRequest<AdminWorkshop & { _id?: string }>('/api/workshops', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return normalizeWorkshop(workshop);
}

export async function updateAdminWorkshop(
  id: string,
  payload: Record<string, unknown>,
  token?: string | null
) {
  const workshop = await apiRequest<AdminWorkshop & { _id?: string }>(`/api/workshops/${id}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return normalizeWorkshop(workshop);
}

export async function publishAdminWorkshop(id: string, token?: string | null) {
  return apiRequest(`/api/workshops/${id}/publish`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ isPublished: true }),
  });
}

export async function closeAdminWorkshop(id: string, token?: string | null) {
  return apiRequest(`/api/workshops/${id}/close`, {
    method: 'PATCH',
    headers: authHeaders(token),
  });
}

export async function archiveAdminWorkshop(id: string, token?: string | null) {
  return apiRequest(`/api/workshops/${id}/archive`, {
    method: 'PATCH',
    headers: authHeaders(token),
  });
}

export async function deleteAdminWorkshop(id: string, token?: string | null) {
  return apiRequest(`/api/workshops/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}
