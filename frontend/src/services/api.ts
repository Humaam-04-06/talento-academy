const DEPLOYED_API_BASE_URL = 'https://api.minhafragrances.pk';

function isLocalAddress(url: string): boolean {
  return /^(https?:\/\/)?(localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/i.test(url);
}

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured) {
    if (isLocalAddress(configured) && !import.meta.env.DEV) {
      return DEPLOYED_API_BASE_URL;
    }
    return configured.replace(/\/$/, '');
  }

  return import.meta.env.DEV ? 'http://localhost:5000' : DEPLOYED_API_BASE_URL;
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
  if (!API_BASE_URL || (!import.meta.env.DEV && isLocalAddress(API_BASE_URL))) {
    throw new ApiError('Academy server is not available on this deployment.', 0, 'API_UNAVAILABLE');
  }

  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      cache: init?.cache ?? 'no-store',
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

function parseSseChunk(buffer: string): { events: Array<{ event: string; data: string }>; rest: string } {
  const events: Array<{ event: string; data: string }> = [];
  const parts = buffer.split('\n\n');
  const rest = parts.pop() ?? '';

  for (const part of parts) {
    let event = 'message';
    const dataLines: string[] = [];
    for (const line of part.split('\n')) {
      if (line.startsWith('event:')) {
        event = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length > 0) {
      events.push({ event, data: dataLines.join('\n') });
    }
  }

  return { events, rest };
}

export async function apiStream<T>(
  path: string,
  init: RequestInit,
  handlers: {
    onToken: (text: string) => void;
  }
): Promise<T> {
  if (!API_BASE_URL || (!import.meta.env.DEV && isLocalAddress(API_BASE_URL))) {
    throw new ApiError('Academy server is not available on this deployment.', 0, 'API_UNAVAILABLE');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      cache: init?.cache ?? 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError('Unable to reach the academy server. Please try again shortly.', 0, 'NETWORK_ERROR');
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(
      payload?.error?.message || payload?.message || 'Request failed',
      response.status,
      payload?.error?.code
    );
  }

  if (!response.body) {
    throw new ApiError('The academy AI stream is unavailable right now.', 502, 'AI_STREAM_UNAVAILABLE');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let donePayload: T | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const parsed = parseSseChunk(buffer);
    buffer = parsed.rest;

    for (const event of parsed.events) {
      if (event.event === 'token') {
        const payload = JSON.parse(event.data) as { text?: string };
        if (typeof payload.text === 'string') {
          handlers.onToken(payload.text);
        }
      } else if (event.event === 'done') {
        donePayload = JSON.parse(event.data) as T;
      } else if (event.event === 'error') {
        const payload = JSON.parse(event.data) as { message?: string };
        throw new ApiError(payload.message || 'The academy AI service is unavailable right now.', 502, 'AI_STREAM_FAILED');
      }
    }
  }

  if (!donePayload) {
    throw new ApiError('The academy AI stream ended before a complete answer arrived.', 502, 'AI_STREAM_INCOMPLETE');
  }

  return donePayload;
}
