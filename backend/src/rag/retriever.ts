import { embedText } from '../integrations/embeddings.client';
import { queryVectors, type PineconeQueryMatch } from '../integrations/pinecone.client';
import type { AcademyAssistantSource } from '../modules/ai/academy-assistant/academyAssistant.types';
import { AppError } from '../utils/apiResponse';
import { mapApprovedSources, type NormalizedKnowledgeSource } from './sourceMapper';

const DEFAULT_TOP_K = 5;
const MAX_TOP_K = 50;
const MAX_EXCERPT_CHARACTERS = 1200;

export interface KnowledgeRetrievalInput {
  query: string;
  topK?: number;
  minimumScore?: number;
  studentId?: string;
  allowedCourseIds?: string[];
}

export interface RetrievedKnowledgeChunk {
  source: AcademyAssistantSource;
  chunkId: string;
  chunkIndex: number;
  score: number;
  text: string;
  sourceVersion?: string;
  contentUpdatedAt?: string;
}

export interface KnowledgeRetrievalResult {
  query: string;
  chunks: RetrievedKnowledgeChunk[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string';
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function excerptFrom(text: string): string {
  const normalized = text.trim().replace(/\s+/gu, ' ');
  if (normalized.length <= MAX_EXCERPT_CHARACTERS) return normalized;
  return `${normalized.slice(0, MAX_EXCERPT_CHARACTERS - 1).trimEnd()}…`;
}

function validateMatch(
  match: PineconeQueryMatch,
  approvedSourceById: Map<string, NormalizedKnowledgeSource>
): RetrievedKnowledgeChunk | undefined {
  if (
    !isRecord(match) ||
    !isNonEmptyString(match.id) ||
    !Number.isFinite(match.score) ||
    !isRecord(match.metadata)
  ) return undefined;

  const metadata = match.metadata;
  if (
    !isNonEmptyString(metadata.sourceId) ||
    !isNonEmptyString(metadata.title) ||
    !isNonEmptyString(metadata.sourceType) ||
    !isNonEmptyString(metadata.chunkId) ||
    !isNonNegativeInteger(metadata.chunkIndex) ||
    !isNonEmptyString(metadata.text) ||
    !isNonEmptyString(metadata.sourceLocationKind) ||
    !isNonEmptyString(metadata.sourceLocationReference) ||
    !isOptionalString(metadata.sourceVersion) ||
    !isOptionalString(metadata.contentUpdatedAt)
  ) {
    return undefined;
  }

  const approvedSource = approvedSourceById.get(metadata.sourceId);
  if (
    !approvedSource ||
    match.id !== metadata.chunkId ||
    metadata.title !== approvedSource.title ||
    metadata.sourceType !== approvedSource.sourceType ||
    metadata.sourceLocationKind !== approvedSource.locationKind ||
    metadata.sourceLocationReference !== approvedSource.locationReference ||
    metadata.sourceVersion !== approvedSource.version ||
    metadata.contentUpdatedAt !== approvedSource.contentUpdatedAt
  ) {
    return undefined;
  }

  const text = metadata.text.trim();
  return {
    source: {
      sourceId: approvedSource.sourceId,
      title: approvedSource.title,
      sourceType: approvedSource.sourceType,
      excerpt: excerptFrom(text),
    },
    chunkId: metadata.chunkId,
    chunkIndex: metadata.chunkIndex,
    score: match.score,
    text,
    ...(metadata.sourceVersion === undefined ? {} : { sourceVersion: metadata.sourceVersion }),
    ...(metadata.contentUpdatedAt === undefined ? {} : { contentUpdatedAt: metadata.contentUpdatedAt }),
  };
}

function providerError(error: unknown): AppError {
  const message = error instanceof Error ? error.message : '';
  if (/missing required .*environment variable/i.test(message)) {
    return new AppError('AI retrieval providers are not configured', 503, 'AI_PROVIDER_UNCONFIGURED');
  }
  return new AppError('Knowledge retrieval provider request failed', 502, 'AI_PROVIDER_ERROR');
}

export async function retrieveKnowledge(
  input: KnowledgeRetrievalInput
): Promise<KnowledgeRetrievalResult> {
  const query = typeof input?.query === 'string' ? input.query.trim() : '';
  if (!query) return { query: '', chunks: [] };

  const topK = input.topK ?? DEFAULT_TOP_K;
  if (!Number.isInteger(topK) || topK < 1 || topK > MAX_TOP_K) {
    throw new AppError(`topK must be an integer from 1 to ${MAX_TOP_K}`, 400, 'AI_INVALID_REQUEST');
  }
  if (input.minimumScore !== undefined && !Number.isFinite(input.minimumScore)) {
    throw new AppError('minimumScore must be a finite number', 400, 'AI_INVALID_REQUEST');
  }

  const approvedSources = mapApprovedSources();
  if (approvedSources.length === 0) return { query, chunks: [] };

  const approvedSourceById = new Map(approvedSources.map((source) => [source.sourceId, source]));
  const approvedSourceIds = [...approvedSourceById.keys()];
  if (approvedSourceIds.length === 0) return { query, chunks: [] };

  const studentScoped = Boolean(input.studentId);
  const allowedCourseIds = new Set((input.allowedCourseIds ?? []).filter(Boolean));

  try {
    const embedding = await embedText(query);
    const vector = embedding?.vector;
    if (
      !Array.isArray(vector) ||
      vector.length === 0 ||
      !vector.every((value: unknown) => typeof value === 'number' && Number.isFinite(value))
    ) {
      throw new AppError('Embedding provider returned an invalid vector', 502, 'AI_PROVIDER_ERROR');
    }
    const result = await queryVectors(vector, topK, {
      sourceId: { $in: approvedSourceIds },
    });

    const chunks: RetrievedKnowledgeChunk[] = [];
    for (const match of result.matches) {
      const chunk = validateMatch(match, approvedSourceById);
      if (!chunk || (input.minimumScore !== undefined && chunk.score < input.minimumScore)) {
        continue;
      }

      if (studentScoped) {
        const metadata = isRecord(match.metadata) ? match.metadata : {};
        const courseId =
          typeof metadata.courseId === 'string'
            ? metadata.courseId
            : typeof metadata.course === 'string'
              ? metadata.course
              : '';
        const visibility = typeof metadata.visibility === 'string' ? metadata.visibility : '';
        const ownerId = typeof metadata.studentId === 'string' ? metadata.studentId : '';

        if (ownerId && ownerId !== input.studentId) {
          continue;
        }
        if (visibility === 'private' && ownerId !== input.studentId) {
          continue;
        }
        if (courseId && allowedCourseIds.size > 0 && !allowedCourseIds.has(courseId)) {
          continue;
        }
        if (courseId && allowedCourseIds.size === 0) {
          continue;
        }
      }

      chunks.push(chunk);
    }
    return { query, chunks };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw providerError(error);
  }
}
