import { getAiProviderConfig } from '../config/aiProvider';
import {
  AiIntegrationError,
  fetchWithTimeout,
  readJsonPayload,
  sanitizeProviderMessage,
} from './aiHttp';

export interface EmbeddingResult {
  vector: number[];
  model: string;
  provider: string;
}

interface OpenAiEmbeddingResponse {
  model?: string;
  data?: Array<{
    embedding?: number[];
  }>;
  error?: {
    message?: string;
  };
}

export async function embedText(text: string): Promise<EmbeddingResult> {
  const input = text.trim();
  if (!input) {
    throw new AiIntegrationError('Cannot embed empty text', 400, 'AI_EMBEDDING_EMPTY_INPUT');
  }

  let config;
  try {
    config = getAiProviderConfig();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'AI provider is not configured';
    throw new AiIntegrationError(message, 503, 'AI_NOT_CONFIGURED');
  }
  const keys = config.embeddings.apiKeys.length > 0 ? config.embeddings.apiKeys : [config.embeddings.apiKey];
  let lastError: Error | null = null;

  for (let i = 0; i < keys.length; i++) {
    const apiKey = keys[i];
    const response = await fetchWithTimeout(`${config.embeddings.baseUrl}/embeddings`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.embeddings.model,
        input,
        ...(config.embeddings.provider === 'openai' ? { dimensions: config.embeddings.dimensions } : {}),
      }),
    });

    const payload = await readJsonPayload<OpenAiEmbeddingResponse>(response);

    if (!response.ok) {
      lastError = new AiIntegrationError(
        sanitizeProviderMessage(payload.error?.message || `Embedding request failed with status ${response.status}`),
        response.status === 429 ? 429 : 502,
        'AI_EMBEDDING_REQUEST_FAILED'
      );
      const shouldRotate =
        i < keys.length - 1 && (response.status === 429 || response.status === 401 || response.status === 403);
      if (shouldRotate) {
        continue;
      }
      throw lastError;
    }

    const vector = payload.data?.[0]?.embedding;
    if (!vector || vector.length === 0) {
      throw new AiIntegrationError('Embedding provider returned an empty vector', 502, 'AI_EMBEDDING_EMPTY_RESPONSE');
    }

    if (vector.length !== config.embeddings.dimensions) {
      throw new AiIntegrationError(
        'Embedding dimension does not match the configured Pinecone index dimension',
        502,
        'AI_EMBEDDING_DIMENSION_MISMATCH'
      );
    }

    return {
      vector,
      model: payload.model || config.embeddings.model,
      provider: config.embeddings.provider,
    };
  }

  throw lastError ?? new AiIntegrationError('Embedding request failed', 502, 'AI_EMBEDDING_REQUEST_FAILED');
}

export async function embedTexts(texts: string[]): Promise<EmbeddingResult[]> {
  const results: EmbeddingResult[] = [];
  for (const text of texts) {
    results.push(await embedText(text));
  }
  return results;
}

export async function checkEmbeddingsConnectivity(): Promise<{
  ok: true;
  dimensions: number;
  model: string;
}> {
  const result = await embedText('talento academy connectivity check');
  return {
    ok: true,
    dimensions: result.vector.length,
    model: result.model,
  };
}
