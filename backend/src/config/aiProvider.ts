import dotenv from 'dotenv';

dotenv.config();

export type LlmProviderName = 'openai';
export type EmbeddingProviderName = 'openai';

export interface LlmProviderConfig {
  provider: LlmProviderName;
  apiKey: string;
  model: string;
  baseUrl: string;
}

export interface EmbeddingProviderConfig {
  provider: EmbeddingProviderName;
  apiKey: string;
  model: string;
  baseUrl: string;
}

export interface PineconeProviderConfig {
  apiKey: string;
  indexName: string;
  indexHost: string;
  namespace: string;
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

export function getAiProviderConfig(): AiProviderConfig {
  const llmApiKey = readRequired('AI_LLM_API_KEY');
  const embeddingApiKey = readOptional('AI_EMBEDDING_API_KEY') || llmApiKey;

  return Object.freeze({
    llm: {
      provider: (readOptional('AI_LLM_PROVIDER') || 'openai') as LlmProviderName,
      apiKey: llmApiKey,
      model: readOptional('AI_LLM_MODEL') || 'gpt-4o-mini',
      baseUrl: readOptional('AI_LLM_BASE_URL') || 'https://api.openai.com/v1',
    },
    embeddings: {
      provider: (readOptional('AI_EMBEDDING_PROVIDER') || 'openai') as EmbeddingProviderName,
      apiKey: embeddingApiKey,
      model: readOptional('AI_EMBEDDING_MODEL') || 'text-embedding-3-small',
      baseUrl: readOptional('AI_EMBEDDING_BASE_URL') || 'https://api.openai.com/v1',
    },
    pinecone: {
      apiKey: readRequired('PINECONE_API_KEY'),
      indexName: readRequired('PINECONE_INDEX'),
      indexHost: readRequired('PINECONE_INDEX_HOST'),
      namespace: readOptional('PINECONE_NAMESPACE') || 'academy',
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
