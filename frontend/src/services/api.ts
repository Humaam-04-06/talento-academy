function isLocalAddress(url: string): boolean {
  return /^(https?:\/\/)?(localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/i.test(url);
}

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured && !(import.meta.env.PROD && isLocalAddress(configured))) {
    return configured.replace(/\/$/, '');
  }

  if (import.meta.env.DEV) {
    return 'http://localhost:5000';
  }

  return '';
}

const API_BASE_URL = resolveApiBaseUrl();

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface ApiErrorBody {
  success?: false;
  error?: {
    message?: string;
    code?: string;
  };
  message?: string;
}

interface ApiSuccessBody<T> {
  success: true;
  data: T;
}

function isSuccessBody<T>(value: unknown): value is ApiSuccessBody<T> {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'success' in value &&
      (value as ApiSuccessBody<T>).success === true &&
      'data' in value
  );
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_BASE_URL || (import.meta.env.PROD && isLocalAddress(API_BASE_URL))) {
    throw new ApiError('Academy server is not available on this deployment.', 0, 'API_UNAVAILABLE');
  }

  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError('Unable to reach the academy server. Please try again shortly.', 0, 'NETWORK_ERROR');
  }

  const payload = (await response.json().catch(() => null)) as ApiSuccessBody<T> | ApiErrorBody | T | null;

  if (!response.ok) {
    const errorBody = payload as ApiErrorBody | null;
    throw new ApiError(
      errorBody?.error?.message || errorBody?.message || 'Request failed',
      response.status,
      errorBody?.error?.code
    );
  }

  if (isSuccessBody<T>(payload)) {
    return payload.data;
  }

  return payload as T;
}

export function authHeaders(token?: string | null): HeadersInit {
  return token ? { Authorization: `Bearer ${token}` } : {};
}
