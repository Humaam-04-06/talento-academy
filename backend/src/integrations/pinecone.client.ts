import { getAiProviderConfig } from '../config/aiProvider';
import {
  AiIntegrationError,
  fetchWithTimeout,
  readJsonPayload,
  sanitizeProviderMessage,
} from './aiHttp';

export interface PineconeVector {
  id: string;
  values: number[];
  metadata?: Record<string, string | number | boolean | string[]>;
}

export interface PineconeQueryMatch {
  id: string;
  score: number;
  metadata?: Record<string, unknown>;
}

export interface PineconeQueryResult {
  matches: PineconeQueryMatch[];
}

interface PineconeQueryResponse {
  matches?: Array<{
    id?: string;
    score?: number;
    metadata?: Record<string, unknown>;
  }>;
  message?: string;
}

interface PineconeStatsResponse {
  totalVectorCount?: number;
  message?: string;
}

function requirePineconeConfig() {
  try {
    return getAiProviderConfig();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'AI provider is not configured';
    throw new AiIntegrationError(message, 503, 'AI_NOT_CONFIGURED');
  }
}

function pineconeHeaders(apiKey: string): HeadersInit {
  return {
    'Api-Key': apiKey,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

function indexBaseUrl(indexHost: string): string {
  return indexHost.startsWith('http') ? indexHost.replace(/\/$/, '') : `https://${indexHost}`;
}

export async function upsertVectors(
  vectors: PineconeVector[],
  namespace?: string
): Promise<{ upsertedCount: number }> {
  if (vectors.length === 0) {
    return { upsertedCount: 0 };
  }

  const config = requirePineconeConfig();
  const response = await fetchWithTimeout(`${indexBaseUrl(config.pinecone.indexHost)}/vectors/upsert`, {
    method: 'POST',
    headers: pineconeHeaders(config.pinecone.apiKey),
    body: JSON.stringify({
      vectors,
      namespace: namespace || config.pinecone.namespace,
    }),
  });

  const payload = await readJsonPayload<{ upsertedCount?: number; message?: string }>(response);

  if (!response.ok) {
    throw new AiIntegrationError(
      sanitizeProviderMessage(payload.message || `Pinecone upsert failed with status ${response.status}`),
      502,
      'AI_PINECONE_UPSERT_FAILED'
    );
  }

  return { upsertedCount: payload.upsertedCount ?? vectors.length };
}

export async function queryVectors(
  vector: number[],
  topK = 5,
  filter?: Record<string, unknown>,
  namespace?: string
): Promise<PineconeQueryResult> {
  const config = requirePineconeConfig();
  const response = await fetchWithTimeout(`${indexBaseUrl(config.pinecone.indexHost)}/query`, {
    method: 'POST',
    headers: pineconeHeaders(config.pinecone.apiKey),
    body: JSON.stringify({
      vector,
      topK,
      includeMetadata: true,
      namespace: namespace || config.pinecone.namespace,
      filter,
    }),
  });

  const payload = await readJsonPayload<PineconeQueryResponse>(response);

  if (!response.ok) {
    throw new AiIntegrationError(
      sanitizeProviderMessage(payload.message || `Pinecone query failed with status ${response.status}`),
      502,
      'AI_PINECONE_QUERY_FAILED'
    );
  }

  return {
    matches: (payload.matches ?? []).map((match) => ({
      id: match.id ?? '',
      score: match.score ?? 0,
      metadata: match.metadata,
    })),
  };
}

export async function checkPineconeConnectivity(): Promise<{
  ok: true;
  indexName: string;
  totalVectorCount: number;
}> {
  const config = requirePineconeConfig();
  const response = await fetchWithTimeout(`${indexBaseUrl(config.pinecone.indexHost)}/describe_index_stats`, {
    method: 'POST',
    headers: pineconeHeaders(config.pinecone.apiKey),
    body: JSON.stringify({}),
  });

  const payload = await readJsonPayload<PineconeStatsResponse>(response);

  if (!response.ok) {
    throw new AiIntegrationError(
      sanitizeProviderMessage(payload.message || `Pinecone stats failed with status ${response.status}`),
      502,
      'AI_PINECONE_STATS_FAILED'
    );
  }

  return {
    ok: true,
    indexName: config.pinecone.indexName,
    totalVectorCount: payload.totalVectorCount ?? 0,
  };
}
