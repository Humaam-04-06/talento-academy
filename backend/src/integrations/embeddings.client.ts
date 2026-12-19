import { getAiProviderConfig } from '../config/aiProvider';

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
    throw new Error('Cannot embed empty text');
  }

  const config = getAiProviderConfig();

  const response = await fetch(`${config.embeddings.baseUrl}/embeddings`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.embeddings.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.embeddings.model,
      input,
    }),
  });

  const payload = (await response.json()) as OpenAiEmbeddingResponse;

  if (!response.ok) {
    throw new Error(
      payload.error?.message || `Embedding request failed with status ${response.status}`
    );
  }

  const vector = payload.data?.[0]?.embedding;
  if (!vector || vector.length === 0) {
    throw new Error('Embedding provider returned an empty vector');
  }

  return {
    vector,
    model: payload.model || config.embeddings.model,
    provider: config.embeddings.provider,
  };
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
