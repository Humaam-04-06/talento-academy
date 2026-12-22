import { apiRequest, authHeaders } from '@/services/api';
import type { AuthResult, LoginPayload, RegisterPayload } from '@/types/auth';

export function loginRequest(payload: LoginPayload) {
  return apiRequest<AuthResult>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function registerRequest(payload: RegisterPayload) {
  return apiRequest<AuthResult>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function changePasswordRequest(
  payload: { currentPassword: string; newPassword: string },
  token?: string | null
) {
  return apiRequest<{ updated: boolean }>('/api/auth/change-password', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}
