import dotenv from 'dotenv';

dotenv.config();

export type LlmProviderName = 'openai' | 'gemini';
export type EmbeddingProviderName = 'openai' | 'gemini';

export interface LlmProviderConfig {
  provider: LlmProviderName;
  apiKey: string;
  apiKeys: string[];
  model: string;
  baseUrl: string;
}

export interface EmbeddingProviderConfig {
  provider: EmbeddingProviderName;
  apiKey: string;
  apiKeys: string[];
  model: string;
  baseUrl: string;
  dimensions: number;
}

export interface PineconeProviderConfig {
  apiKey: string;
  indexName: string;
  indexHost: string;
  namespace: string;
  publicNamespace: string;
}

export interface AiProviderConfig {
  llm: LlmProviderConfig;
  embeddings: EmbeddingProviderConfig;
  pinecone: PineconeProviderConfig;
}

function readOptional(name: string): string {
  return process.env[name]?.trim() ?? '';
}

function readRequired(name: string): string {
  const value = readOptional(name);
  if (!value) {
    throw new Error(
      `Missing required AI environment variable: ${name}. Check backend/.env against backend/.env.example.`
    );
  }
  return value;
}

function readKeyList(listVar: string, singleVar: string, fallbackKey = ''): string[] {
  const fromList = readOptional(listVar)
    .split(',')
    .map((key) => key.trim())
    .filter(Boolean);
  if (fromList.length > 0) {
    return fromList;
  }
  const single = readOptional(singleVar) || fallbackKey;
  return single ? [single] : [];
}

export function getAiProviderConfig(): AiProviderConfig {
  const llmApiKeys = readKeyList('AI_LLM_API_KEYS', 'AI_LLM_API_KEY');
  if (llmApiKeys.length === 0) {
    throw new Error(
      'Missing required AI environment variable: AI_LLM_API_KEY (or AI_LLM_API_KEYS). Check backend/.env against backend/.env.example.'
    );
  }
  const llmApiKey = llmApiKeys[0];
  const embeddingApiKeys = readKeyList('AI_EMBEDDING_API_KEYS', 'AI_EMBEDDING_API_KEY', llmApiKey);
  const embeddingApiKey = embeddingApiKeys[0];

  const llmProvider = (readOptional('AI_LLM_PROVIDER') || 'openai') as LlmProviderName;
  const embeddingProvider = (readOptional('AI_EMBEDDING_PROVIDER') || llmProvider) as EmbeddingProviderName;

  const defaultLlmBaseUrl =
    llmProvider === 'gemini'
      ? 'https://generativelanguage.googleapis.com/v1beta/openai'
      : 'https://api.openai.com/v1';
  const defaultEmbeddingBaseUrl =
    embeddingProvider === 'gemini'
      ? 'https://generativelanguage.googleapis.com/v1beta/openai'
      : 'https://api.openai.com/v1';

  const dimensions = Number(readOptional('AI_EMBEDDING_DIMENSIONS') || '1024');
  if (!Number.isInteger(dimensions) || dimensions <= 0) {
    throw new Error('AI_EMBEDDING_DIMENSIONS must be a positive integer that matches the Pinecone index.');
  }

  return Object.freeze({
    llm: {
      provider: llmProvider,
      apiKey: llmApiKey,
      apiKeys: llmApiKeys,
      model:
        readOptional('AI_LLM_MODEL') ||
        (llmProvider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'),
      baseUrl: readOptional('AI_LLM_BASE_URL') || defaultLlmBaseUrl,
    },
    embeddings: {
      provider: embeddingProvider,
      apiKey: embeddingApiKey,
      apiKeys: embeddingApiKeys,
      model:
        readOptional('AI_EMBEDDING_MODEL') ||
        (embeddingProvider === 'gemini' ? 'text-embedding-004' : 'text-embedding-3-small'),
      baseUrl: readOptional('AI_EMBEDDING_BASE_URL') || defaultEmbeddingBaseUrl,
      dimensions,
    },
    pinecone: {
      apiKey: readRequired('PINECONE_API_KEY'),
      indexName: readRequired('PINECONE_INDEX'),
      indexHost: readRequired('PINECONE_INDEX_HOST'),
      namespace: readOptional('PINECONE_NAMESPACE') || 'academy',
      publicNamespace: readOptional('PINECONE_PUBLIC_NAMESPACE') || 'public-faq',
    },
  });
}

export function isAiProviderConfigured(): boolean {
  try {
    getAiProviderConfig();
    return true;
  } catch {
    return false;
  }
}

export function getAiProviderStatus(): {
  configured: boolean;
  llmProvider: string | null;
  embeddingProvider: string | null;
  embeddingDimensions: number | null;
} {
  try {
    const config = getAiProviderConfig();
    return {
      configured: true,
      llmProvider: config.llm.provider,
      embeddingProvider: config.embeddings.provider,
      embeddingDimensions: config.embeddings.dimensions,
    };
  } catch {
    return {
      configured: false,
      llmProvider: null,
      embeddingProvider: null,
      embeddingDimensions: null,
    };
  }
}
