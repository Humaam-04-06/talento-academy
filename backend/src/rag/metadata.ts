import { createHash } from 'node:crypto';
import type { KnowledgeSourceType } from '../modules/ai/academy-assistant/academyAssistant.types';
import type { PineconeVector } from '../integrations/pinecone.client';
import type { KnowledgeSourceLocationKind } from './sources/approvedSources';
import type { TextChunk } from './chunker';
import type { NormalizedKnowledgeSource } from './sourceMapper';

export interface RagChunkMetadata {
  sourceId: string;
  chunkId: string;
  chunkIndex: number;
  title: string;
  sourceType: KnowledgeSourceType;
  sourceLocationKind: KnowledgeSourceLocationKind;
  sourceLocationReference: string;
  sourceVersion?: string;
  contentUpdatedAt?: string;
}

export function createChunkMetadata(
  source: NormalizedKnowledgeSource,
  chunk: TextChunk
): RagChunkMetadata {
  const normalizedContent = chunk.text.normalize('NFC').trim().replace(/\s+/gu, ' ');
  const contentHash = createHash('sha256').update(normalizedContent).digest('hex');
  const chunkHash = createHash('sha256')
    .update(`${source.sourceId}\0${contentHash}`)
    .digest('hex');

  // Repeated normalized chunks in one source share an ID; ingestion should deduplicate before upsert.

  return {
    sourceId: source.sourceId,
    chunkId: `chunk_${chunkHash}`,
    chunkIndex: chunk.index,
    title: source.title,
    sourceType: source.sourceType,
    sourceLocationKind: source.locationKind,
    sourceLocationReference: source.locationReference,
    ...(source.version === undefined ? {} : { sourceVersion: source.version }),
    ...(source.contentUpdatedAt === undefined
      ? {}
      : { contentUpdatedAt: source.contentUpdatedAt }),
  };
}

export function toPineconeMetadata(
  metadata: RagChunkMetadata,
  chunkText: string
): NonNullable<PineconeVector['metadata']> {
  return {
    sourceId: metadata.sourceId,
    chunkId: metadata.chunkId,
    chunkIndex: metadata.chunkIndex,
    title: metadata.title,
    sourceType: metadata.sourceType,
    sourceLocationKind: metadata.sourceLocationKind,
    sourceLocationReference: metadata.sourceLocationReference,
    text: chunkText,
    ...(metadata.sourceVersion === undefined ? {} : { sourceVersion: metadata.sourceVersion }),
    ...(metadata.contentUpdatedAt === undefined
      ? {}
      : { contentUpdatedAt: metadata.contentUpdatedAt }),
  };
}
