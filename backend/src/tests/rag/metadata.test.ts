import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createChunkMetadata, toPineconeMetadata } from '../../rag/metadata';
import type { TextChunk } from '../../rag/chunker';
import type { NormalizedKnowledgeSource } from '../../rag/sourceMapper';

const source: NormalizedKnowledgeSource = {
  sourceId: 'test-source',
  title: 'Test source',
  sourceType: 'faq',
  locationKind: 'file',
  locationReference: 'private/test.txt',
  approval: { approvedBy: 'reviewer', approvedAt: '2026-12-20', evidence: 'private-ticket' },
};

function chunk(text: string, index: number): TextChunk {
  return { text, index };
}

test('creates deterministic IDs from source identity and normalized content, not index', () => {
  const first = createChunkMetadata(source, chunk(' Same   content ', 0));
  const moved = createChunkMetadata(source, chunk('Same content', 4));
  assert.equal(first.chunkId, moved.chunkId);
  assert.notEqual(first.chunkIndex, moved.chunkIndex);
  assert.notEqual(first.chunkId, createChunkMetadata({ ...source, sourceId: 'other-source' }, chunk('Same content', 0)).chunkId);
  assert.notEqual(first.chunkId, createChunkMetadata(source, chunk('Different content', 0)).chunkId);
});

test('keeps index and source metadata, and excludes approval evidence from Pinecone metadata', () => {
  const metadata = createChunkMetadata(source, chunk('Chunk text', 3));
  assert.equal(metadata.chunkIndex, 3);
  assert.equal(metadata.sourceLocationReference, source.locationReference);
  assert.deepEqual(toPineconeMetadata(metadata, 'Chunk text'), {
    sourceId: source.sourceId,
    chunkId: metadata.chunkId,
    chunkIndex: 3,
    title: source.title,
    sourceType: source.sourceType,
    sourceLocationKind: 'file',
    sourceLocationReference: source.locationReference,
    text: 'Chunk text',
  });
  assert.equal('approval' in metadata, false);
  assert.equal('approval' in toPineconeMetadata(metadata, 'Chunk text'), false);
});

test('omits undefined optional metadata fields', () => {
  const metadata = createChunkMetadata(source, chunk('Chunk text', 0));
  const pinecone = toPineconeMetadata(metadata, 'Chunk text');
  assert.equal('sourceVersion' in pinecone, false);
  assert.equal('contentUpdatedAt' in pinecone, false);
});
