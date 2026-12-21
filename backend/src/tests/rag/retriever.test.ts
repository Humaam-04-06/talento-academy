import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { approvedSources, type ApprovedKnowledgeSource } from '../../rag/sources/approvedSources';
import { retrieveKnowledge } from '../../rag/retriever';

const source: ApprovedKnowledgeSource = {
  sourceId: 'test-approved-source',
  title: 'Test source',
  sourceType: 'faq',
  location: { kind: 'file', reference: 'private/test.txt' },
  approval: { approvedBy: 'reviewer', approvedAt: '2026-12-20', evidence: 'private-evidence' },
  version: 'v1',
  contentUpdatedAt: '2026-12-19',
};

const envKeys = [
  'AI_LLM_API_KEY',
  'AI_EMBEDDING_API_KEY',
  'AI_EMBEDDING_DIMENSIONS',
  'PINECONE_API_KEY',
  'PINECONE_INDEX',
  'PINECONE_INDEX_HOST',
  'PINECONE_NAMESPACE',
] as const;
let originalSources: ApprovedKnowledgeSource[];
let originalFetch: typeof globalThis.fetch;
let originalEnvironment: Partial<Record<(typeof envKeys)[number], string>>;

beforeEach(() => {
  originalSources = [...approvedSources];
  originalFetch = globalThis.fetch;
  originalEnvironment = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  approvedSources.splice(0, approvedSources.length, source);
  process.env.AI_LLM_API_KEY = 'test-key';
  process.env.AI_EMBEDDING_API_KEY = 'test-key';
  process.env.AI_EMBEDDING_DIMENSIONS = '3';
  process.env.PINECONE_API_KEY = 'test-key';
  process.env.PINECONE_INDEX = 'test-index';
  process.env.PINECONE_INDEX_HOST = 'https://pinecone.test';
  process.env.PINECONE_NAMESPACE = 'test';
});

afterEach(() => {
  approvedSources.splice(0, approvedSources.length, ...originalSources);
  globalThis.fetch = originalFetch;
  for (const key of envKeys) {
    const value = originalEnvironment[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function embeddingResponse(): Response {
  return jsonResponse({ data: [{ embedding: [0.1, 0.2, 0.3] }] });
}

function pineconeMatch(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const metadata = {
    sourceId: source.sourceId,
    title: source.title,
    sourceType: source.sourceType,
    chunkId: 'chunk-test-1',
    chunkIndex: 2,
    text: '  Retrieved   academy context. ',
    sourceLocationKind: source.location.kind,
    sourceLocationReference: source.location.reference,
    sourceVersion: source.version,
    contentUpdatedAt: source.contentUpdatedAt,
  };
  return { id: 'chunk-test-1', score: 0.83, metadata, ...overrides };
}

test('filters Pinecone query to approved source IDs and returns validated citation data', async () => {
  let queryBody: Record<string, unknown> | undefined;
  let calls = 0;
  globalThis.fetch = async (input, init) => {
    calls += 1;
    if (String(input).endsWith('/embeddings')) return embeddingResponse();
    queryBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return jsonResponse({ matches: [pineconeMatch()] });
  };

  const result = await retrieveKnowledge({ query: '  question  ', topK: 4 });
  assert.equal(calls, 2);
  assert.deepEqual(queryBody?.filter, { sourceId: { $in: [source.sourceId] } });
  assert.deepEqual(result.chunks[0], {
    source: {
      sourceId: source.sourceId,
      title: source.title,
      sourceType: source.sourceType,
      excerpt: 'Retrieved academy context.',
    },
    chunkId: 'chunk-test-1',
    chunkIndex: 2,
    score: 0.83,
    text: 'Retrieved   academy context.',
    sourceVersion: source.version,
    contentUpdatedAt: source.contentUpdatedAt,
  });
  assert.equal('url' in result.chunks[0].source, false);
  assert.equal(JSON.stringify(result).includes(source.location.reference), false);
});

test('ignores malformed, inconsistent, and unapproved Pinecone matches', async () => {
  globalThis.fetch = async (input) => String(input).endsWith('/embeddings')
    ? embeddingResponse()
    : jsonResponse({ matches: [
      pineconeMatch(),
      pineconeMatch({ id: 'different-id' }),
      pineconeMatch({ metadata: { sourceId: 'unapproved', title: source.title } }),
      pineconeMatch({ metadata: { ...(pineconeMatch().metadata as object), title: 'wrong title' } }),
      { id: '', score: 0.5, metadata: {} },
    ] });

  const result = await retrieveKnowledge({ query: 'question' });
  assert.equal(result.chunks.length, 1);
  assert.equal(result.chunks[0].chunkId, 'chunk-test-1');
});

test('does not call embedding or Pinecone when the approved registry is empty', async () => {
  approvedSources.splice(0, approvedSources.length);
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return embeddingResponse();
  };

  assert.deepEqual(await retrieveKnowledge({ query: 'question' }), { query: 'question', chunks: [] });
  assert.equal(calls, 0);
});
