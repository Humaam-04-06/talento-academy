import { getAiProviderConfig } from '../config/aiProvider';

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

export async function upsertVectors(vectors: PineconeVector[]): Promise<{ upsertedCount: number }> {
  if (vectors.length === 0) {
    return { upsertedCount: 0 };
  }

  const config = getAiProviderConfig();
  const response = await fetch(`${indexBaseUrl(config.pinecone.indexHost)}/vectors/upsert`, {
    method: 'POST',
    headers: pineconeHeaders(config.pinecone.apiKey),
    body: JSON.stringify({
      vectors,
      namespace: config.pinecone.namespace,
    }),
  });

  const payload = (await response.json()) as { upsertedCount?: number; message?: string };

  if (!response.ok) {
    throw new Error(payload.message || `Pinecone upsert failed with status ${response.status}`);
  }

  return { upsertedCount: payload.upsertedCount ?? vectors.length };
}

export async function queryVectors(
  vector: number[],
  topK = 5,
  filter?: Record<string, unknown>
): Promise<PineconeQueryResult> {
  const config = getAiProviderConfig();
  const response = await fetch(`${indexBaseUrl(config.pinecone.indexHost)}/query`, {
    method: 'POST',
    headers: pineconeHeaders(config.pinecone.apiKey),
    body: JSON.stringify({
      vector,
      topK,
      includeMetadata: true,
      namespace: config.pinecone.namespace,
      filter,
    }),
  });

  const payload = (await response.json()) as PineconeQueryResponse;

  if (!response.ok) {
    throw new Error(payload.message || `Pinecone query failed with status ${response.status}`);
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
  const config = getAiProviderConfig();
  const response = await fetch(`${indexBaseUrl(config.pinecone.indexHost)}/describe_index_stats`, {
    method: 'POST',
    headers: pineconeHeaders(config.pinecone.apiKey),
    body: JSON.stringify({}),
  });

  const payload = (await response.json()) as PineconeStatsResponse;

  if (!response.ok) {
    throw new Error(payload.message || `Pinecone stats failed with status ${response.status}`);
  }

  return {
    ok: true,
    indexName: config.pinecone.indexName,
    totalVectorCount: payload.totalVectorCount ?? 0,
  };
}
