import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { runKnowledgeIngestion, type IngestionAdapters } from '../../scripts/ingest-knowledge';
import { approvedSources, type ApprovedKnowledgeSource } from '../../src/rag/sources/approvedSources';

let tempRoot: string;
let originalSources: ApprovedKnowledgeSource[];
let originalEnv: Record<string, string | undefined>;
let adapters: IngestionAdapters;

const configKeys = [
  'RAG_INGESTION_SOURCE_ROOT',
  'RAG_CHUNK_MAX_CHARACTERS',
  'RAG_CHUNK_OVERLAP_CHARACTERS',
  'RAG_UPSERT_BATCH_SIZE',
] as const;

function source(sourceId: string, reference: string): ApprovedKnowledgeSource {
  return {
    sourceId,
    title: `Synthetic ${sourceId}`,
    sourceType: 'faq',
    location: { kind: 'file', reference },
    approval: {
      approvedBy: 'test fixture',
      approvedAt: '2026-12-21',
      evidence: 'test-only synthetic approval fixture',
    },
  };
}

beforeEach(async () => {
  tempRoot = await mkdtemp(path.join(os.tmpdir(), 'talento-rag-ingestion-'));
  originalSources = [...approvedSources];
  originalEnv = Object.fromEntries(configKeys.map((key) => [key, process.env[key]]));
  approvedSources.splice(0, approvedSources.length);
  process.env.RAG_INGESTION_SOURCE_ROOT = tempRoot;
  process.env.RAG_CHUNK_MAX_CHARACTERS = '10';
  process.env.RAG_CHUNK_OVERLAP_CHARACTERS = '0';
  process.env.RAG_UPSERT_BATCH_SIZE = '2';
  adapters = {
    embedTexts: async (texts) => texts.map(() => ({
      vector: [0.1, 0.2], model: 'test-model', provider: 'test-provider',
    })),
    upsertVectors: async (vectors) => ({ upsertedCount: vectors.length }),
  };
});

afterEach(async () => {
  approvedSources.splice(0, approvedSources.length, ...originalSources);
  for (const key of configKeys) {
    const value = originalEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  await rm(tempRoot, { recursive: true, force: true });
});

async function writeSource(relativePath: string, content: string): Promise<void> {
  const targetPath = path.join(tempRoot, relativePath);
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, content, 'utf8');
}

test('empty registry exits successfully without invoking provider adapters', async () => {
  let embeddingCalls = 0;
  let upsertCalls = 0;
  adapters.embedTexts = async () => { embeddingCalls += 1; return []; };
  adapters.upsertVectors = async () => { upsertCalls += 1; return { upsertedCount: 0 }; };
  delete process.env.RAG_INGESTION_SOURCE_ROOT;

  assert.equal(await runKnowledgeIngestion(adapters), 0);
  assert.equal(embeddingCalls, 0);
  assert.equal(upsertCalls, 0);
});

test('reads only registered files, chunks, batches, and creates deterministic IDs', async () => {
  await writeSource('approved.txt', 'alpha beta gamma delta epsilon zeta eta theta');
  await writeSource('unregistered.txt', 'must not be read or submitted');
  approvedSources.push(source('synthetic-approved', 'approved.txt'));
  const embeddingBatches: string[][] = [];
  const upsertedIds: string[][] = [];
  adapters.embedTexts = async (texts) => {
    embeddingBatches.push([...texts]);
    return texts.map(() => ({ vector: [0.1, 0.2], model: 'test-model', provider: 'test-provider' }));
  };
  adapters.upsertVectors = async (vectors) => {
    upsertedIds.push(vectors.map(({ id }) => id));
    return { upsertedCount: vectors.length };
  };

  assert.equal(await runKnowledgeIngestion(adapters), 0);
  assert.ok(embeddingBatches.length > 1);
  assert.ok(embeddingBatches.every((batch) => batch.length <= 2));
  assert.equal(upsertedIds.length, embeddingBatches.length);
  assert.ok(upsertedIds.every((batch) => batch.length <= 2));
  assert.ok(upsertedIds.flat().every((id) => id.startsWith('chunk_')));
  assert.ok(embeddingBatches.flat().join(' ').includes('alpha'));
  assert.equal(embeddingBatches.flat().join(' ').includes('must not be read'), false);
});

test('rejects traversal outside the configured source root before provider calls', async () => {
  await writeSource('outside.txt', 'not allowed');
  approvedSources.push(source('synthetic-traversal', '../outside.txt'));
  let calls = 0;
  adapters.embedTexts = async () => { calls += 1; return []; };
  adapters.upsertVectors = async () => { calls += 1; return { upsertedCount: 0 }; };
  assert.equal(await runKnowledgeIngestion(adapters), 1);
  assert.equal(calls, 0);
});

test('handles missing files and empty source content as failures', async () => {
  await writeSource('empty.txt', '  \n');
  approvedSources.push(source('missing', 'missing.txt'), source('empty', 'empty.txt'));
  let providerCalls = 0;
  adapters.embedTexts = async () => { providerCalls += 1; return []; };
  assert.equal(await runKnowledgeIngestion(adapters), 1);
  assert.equal(providerCalls, 0);
});

test('fails on embedding errors, count mismatches, and invalid vectors', async () => {
  await writeSource('content.txt', 'one two three four five six seven eight nine ten eleven twelve');
  approvedSources.push(source('synthetic-embedding', 'content.txt'));
  adapters.embedTexts = async () => { throw new Error('synthetic provider failure'); };
  assert.equal(await runKnowledgeIngestion(adapters), 1);
  adapters.embedTexts = async () => [];
  assert.equal(await runKnowledgeIngestion(adapters), 1);
  adapters.embedTexts = async (texts) => texts.map(() => ({
    vector: [Number.NaN], model: 'test-model', provider: 'test-provider',
  }));
  let upsertCalls = 0;
  adapters.upsertVectors = async () => { upsertCalls += 1; return { upsertedCount: 1 }; };
  assert.equal(await runKnowledgeIngestion(adapters), 1);
  assert.equal(upsertCalls, 0);
});

test('fails on Pinecone exceptions and mismatched upsert counts', async () => {
  await writeSource('content.txt', 'one two three four five six seven eight nine ten eleven twelve');
  approvedSources.push(source('synthetic-upsert', 'content.txt'));
  let batchCalls = 0;
  adapters.upsertVectors = async (vectors) => {
    batchCalls += 1;
    if (batchCalls === 1) return { upsertedCount: vectors.length };
    throw new Error('synthetic Pinecone failure');
  };
  assert.equal(await runKnowledgeIngestion(adapters), 1);
  assert.ok(batchCalls > 1);
  batchCalls = 0;
  adapters.upsertVectors = async (vectors) => {
    batchCalls += 1;
    return { upsertedCount: Math.max(0, vectors.length - 1) };
  };
  assert.equal(await runKnowledgeIngestion(adapters), 1);
  assert.equal(batchCalls, 1);
});

test('re-ingestion of unchanged content produces the same deterministic chunk IDs', async () => {
  await writeSource('stable.md', 'same source text with enough words to form more than one chunk');
  approvedSources.push(source('synthetic-stable-id', 'stable.md'));
  let currentRunIds: string[] = [];
  adapters.upsertVectors = async (vectors) => {
    currentRunIds.push(...vectors.map(({ id }) => id));
    return { upsertedCount: vectors.length };
  };
  assert.equal(await runKnowledgeIngestion(adapters), 0);
  const firstRunIds = [...currentRunIds];
  currentRunIds = [];
  assert.equal(await runKnowledgeIngestion(adapters), 0);
  assert.deepEqual(currentRunIds, firstRunIds);
});
