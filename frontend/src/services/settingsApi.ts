import { apiRequest, authHeaders } from '@/services/api';

export interface AcademyChatSettings {
  faqChatPrompt: string;
  courseAdvisorPrompt: string;
}

export async function fetchAcademySettings(token?: string | null) {
  return apiRequest<AcademyChatSettings>('/api/settings', {
    headers: authHeaders(token),
  });
}

export async function updateAcademySettings(payload: Partial<AcademyChatSettings>, token?: string | null) {
  return apiRequest<AcademyChatSettings>('/api/settings', {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}
