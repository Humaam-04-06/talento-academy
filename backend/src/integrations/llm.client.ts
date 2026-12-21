import { getAiProviderConfig } from '../config/aiProvider';
import {
  AiIntegrationError,
  fetchWithTimeout,
  readJsonPayload,
  sanitizeProviderMessage,
} from './aiHttp';

export interface LlmChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmChatRequest {
  messages: LlmChatMessage[];
  temperature?: number;
  maxTokens?: number;
  json?: boolean;
}

export interface LlmChatResponse {
  content: string;
  model: string;
  provider: string;
}

interface OpenAiChatCompletionResponse {
  model?: string;
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
  };
}

function readProviderErrorMessage(payload: unknown): string {
  const record = Array.isArray(payload) ? payload[0] : payload;
  if (!record || typeof record !== 'object') {
    return '';
  }
  const error = (record as { error?: { message?: string } }).error;
  return typeof error?.message === 'string' ? error.message : '';
}

async function requestChatCompletion(
  request: LlmChatRequest,
  stream: boolean
): Promise<{ response: Response; model: string; provider: string }> {
  let config;
  try {
    config = getAiProviderConfig();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'AI provider is not configured';
    throw new AiIntegrationError(message, 503, 'AI_NOT_CONFIGURED');
  }
  const keys = config.llm.apiKeys.length > 0 ? config.llm.apiKeys : [config.llm.apiKey];
  const models =
    config.llm.provider === 'gemini'
      ? [...new Set([config.llm.model, 'gemini-3.5-flash-lite', 'gemini-3.8-flash'])]
      : [config.llm.model];
  let lastError: Error | null = null;

  for (const model of models) {
    for (let i = 0; i < keys.length; i++) {
      const apiKey = keys[i];
      const response = await fetchWithTimeout(`${config.llm.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: request.messages,
          temperature: request.temperature ?? 0.2,
          max_tokens: request.maxTokens ?? 800,
          ...(request.json && !stream ? { response_format: { type: 'json_object' } } : {}),
          ...(stream ? { stream: true } : {}),
        }),
      });

      if (response.ok) {
        return { response, model, provider: config.llm.provider };
      }

      const payload = await readJsonPayload<OpenAiChatCompletionResponse | OpenAiChatCompletionResponse[]>(response);
      const providerMessage = readProviderErrorMessage(payload);
      lastError = new AiIntegrationError(
        sanitizeProviderMessage(providerMessage || `LLM request failed with status ${response.status}`),
        response.status === 429 ? 429 : 502,
        'AI_LLM_REQUEST_FAILED'
      );
      const shouldRotate =
        i < keys.length - 1 && (response.status === 429 || response.status === 401 || response.status === 403);
      if (shouldRotate) {
        continue;
      }
      const modelUnavailable =
        response.status === 404 && /no longer available|not found|not available/i.test(providerMessage);
      if (modelUnavailable) {
        break;
      }
      throw lastError;
    }
  }

  throw lastError ?? new AiIntegrationError('LLM request failed for all configured API keys', 502, 'AI_LLM_REQUEST_FAILED');
}

export async function generateChatCompletion(
  request: LlmChatRequest
): Promise<LlmChatResponse> {
  const { response, model, provider } = await requestChatCompletion(request, false);
  const payload = await readJsonPayload<OpenAiChatCompletionResponse | OpenAiChatCompletionResponse[]>(response);
  const completion = Array.isArray(payload) ? payload[0] : payload;
  const content = completion?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new AiIntegrationError('LLM returned an empty completion', 502, 'AI_LLM_EMPTY_RESPONSE');
  }

  return {
    content,
    model: completion?.model || model,
    provider,
  };
}

export async function* streamChatCompletion(
  request: LlmChatRequest
): AsyncGenerator<string> {
  const { response } = await requestChatCompletion(request, true);
  if (!response.body) {
    throw new AiIntegrationError('LLM returned an empty stream', 502, 'AI_LLM_EMPTY_RESPONSE');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let emitted = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) {
        continue;
      }
      const data = trimmed.slice(5).trim();
      if (!data || data === '[DONE]') {
        continue;
      }
      try {
        const parsed = JSON.parse(data) as {
          choices?: Array<{ delta?: { content?: string }; message?: { content?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta?.content ?? parsed.choices?.[0]?.message?.content ?? '';
        if (delta) {
          emitted = true;
          yield delta;
        }
      } catch {
        // Ignore incomplete or keepalive stream frames.
      }
    }
  }

  if (!emitted) {
    throw new AiIntegrationError('LLM returned an empty completion', 502, 'AI_LLM_EMPTY_RESPONSE');
  }
}

export async function checkLlmConnectivity(): Promise<{ ok: true; model: string }> {
  const result = await generateChatCompletion({
    messages: [
      { role: 'system', content: 'Reply with the single word: ok' },
      { role: 'user', content: 'ping' },
    ],
    maxTokens: 8,
    temperature: 0,
  });

  return { ok: true, model: result.model };
}
