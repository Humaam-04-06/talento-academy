import { apiRequest } from '@/services/api';

export function postCourseAdvisor<T>(body: unknown) {
  return apiRequest<T>('/api/ai/course-advisor', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function postAcademyAssistant<T>(body: unknown) {
  return apiRequest<T>('/api/ai/academy-assistant', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function postPublicFaq<T>(body: unknown) {
  return apiRequest<T>('/api/ai/public-faq', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
