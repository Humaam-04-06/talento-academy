export class AiIntegrationError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 502, code = 'AI_PROVIDER_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, AiIntegrationError.prototype);
  }
}

const SECRET_PATTERN = /(sk-[a-zA-Z0-9_-]+|pcsk_[a-zA-Z0-9_-]+|Bearer\s+[a-zA-Z0-9._-]+|Api-Key\s+[a-zA-Z0-9._-]+)/gi;

export function sanitizeProviderMessage(message: string): string {
  return message.replace(SECRET_PATTERN, '[redacted]').slice(0, 300);
}

export function getAiRequestTimeoutMs(): number {
  const parsed = Number(process.env.AI_REQUEST_TIMEOUT_MS || '20000');
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 20000;
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = getAiRequestTimeoutMs()
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AiIntegrationError('AI provider request timed out', 504, 'AI_PROVIDER_TIMEOUT');
    }
    throw new AiIntegrationError('Unable to reach the AI provider', 502, 'AI_PROVIDER_UNREACHABLE');
  } finally {
    clearTimeout(timer);
  }
}

export async function readJsonPayload<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new AiIntegrationError('AI provider returned an unreadable response', 502, 'AI_PROVIDER_INVALID_RESPONSE');
  }
}
