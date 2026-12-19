import { getAiProviderConfig } from '../config/aiProvider';

export interface LlmChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmChatRequest {
  messages: LlmChatMessage[];
  temperature?: number;
  maxTokens?: number;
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
    const response = await fetch(`${config.llm.baseUrl}/chat/completions`, {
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
      }),
    });

    const payload = (await response.json()) as OpenAiChatCompletionResponse;

    if (!response.ok) {
      lastError = new Error(
        payload.error?.message || `LLM request failed with status ${response.status}`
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
      throw new Error('LLM returned an empty completion');
    }

    return {
      content,
      model: payload.model || config.llm.model,
      provider: config.llm.provider,
    };
  }

  throw lastError ?? new Error('LLM request failed for all configured API keys');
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
