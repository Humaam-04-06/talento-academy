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

export async function generateChatCompletion(
  request: LlmChatRequest
): Promise<LlmChatResponse> {
  const config = getAiProviderConfig();
  const keys = config.llm.apiKeys.length > 0 ? config.llm.apiKeys : [config.llm.apiKey];
  let lastError: Error | null = null;

  for (let i = 0; i < keys.length; i++) {
    const apiKey = keys[i];
    const response = await fetchWithTimeout(`${config.llm.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.llm.model,
        messages: request.messages,
        temperature: request.temperature ?? 0.2,
        max_tokens: request.maxTokens ?? 800,
        ...(request.json ? { response_format: { type: 'json_object' } } : {}),
      }),
    });

    const payload = await readJsonPayload<OpenAiChatCompletionResponse>(response);

    if (!response.ok) {
      lastError = new AiIntegrationError(
        sanitizeProviderMessage(payload.error?.message || `LLM request failed with status ${response.status}`),
        response.status === 429 ? 429 : 502,
        'AI_LLM_REQUEST_FAILED'
      );
      const shouldRotate =
        i < keys.length - 1 && (response.status === 429 || response.status === 401 || response.status === 403);
      if (shouldRotate) {
        continue;
      }
      throw lastError;
    }

    const content = payload.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new AiIntegrationError('LLM returned an empty completion', 502, 'AI_LLM_EMPTY_RESPONSE');
    }

    return {
      content,
      model: payload.model || config.llm.model,
      provider: config.llm.provider,
    };
  }

  throw lastError ?? new AiIntegrationError('LLM request failed for all configured API keys', 502, 'AI_LLM_REQUEST_FAILED');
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
