import { apiRequest } from '@/services/api';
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
