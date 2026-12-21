import { realpath, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { embedTexts } from '../src/integrations/embeddings.client';
import { upsertVectors, type PineconeVector } from '../src/integrations/pinecone.client';
import { chunkText, type TextChunk } from '../src/rag/chunker';
import { createChunkMetadata, toPineconeMetadata } from '../src/rag/metadata';
import { mapApprovedSources, type NormalizedKnowledgeSource } from '../src/rag/sourceMapper';

export interface IngestionAdapters {
  embedTexts: typeof embedTexts;
  upsertVectors: typeof upsertVectors;
}

const sharedAdapters: IngestionAdapters = { embedTexts, upsertVectors };

interface IngestionConfig {
  sourceRoot: string;
  maxCharacters: number;
  overlapCharacters: number;
  batchSize: number;
}

interface SourceResult {
  sourceId: string;
  success: boolean;
  attemptedChunks: number;
  upsertedChunks: number;
  failureStage?: string;
}

class IngestionError extends Error {}

const DEFAULT_MAX_CHARACTERS = 1200;
const DEFAULT_OVERLAP_CHARACTERS = 150;
const DEFAULT_BATCH_SIZE = 50;
const MAX_UPSERT_BATCH_SIZE = 100;
const SUPPORTED_SOURCE_TYPES = new Set([
  'course',
  'workshop',
  'mentor',
  'faq',
  'policy',
  'page',
]);
const SUPPORTED_TEXT_EXTENSIONS = new Set(['.txt', '.md']);

function integerFromEnv(name: string, fallback: number, minimum: number): number {
  const rawValue = process.env[name]?.trim();
  if (!rawValue) return fallback;

  const value = Number(rawValue);
  if (!Number.isSafeInteger(value) || value < minimum) {
    const expected = minimum === 0 ? 'a non-negative integer' : 'a positive integer';
    throw new IngestionError(`${name} must be ${expected}`);
  }
  return value;
}

function loadConfig(): IngestionConfig {
  const sourceRoot = process.env.RAG_INGESTION_SOURCE_ROOT?.trim();
  if (!sourceRoot) {
    throw new IngestionError('RAG_INGESTION_SOURCE_ROOT must be configured before ingesting file sources');
  }

  const maxCharacters = integerFromEnv(
    'RAG_CHUNK_MAX_CHARACTERS',
    DEFAULT_MAX_CHARACTERS,
    1
  );
  const overlapCharacters = integerFromEnv(
    'RAG_CHUNK_OVERLAP_CHARACTERS',
    DEFAULT_OVERLAP_CHARACTERS,
    0
  );
  const batchSize = integerFromEnv('RAG_UPSERT_BATCH_SIZE', DEFAULT_BATCH_SIZE, 1);
  if (batchSize > MAX_UPSERT_BATCH_SIZE) {
    throw new IngestionError(`RAG_UPSERT_BATCH_SIZE must not exceed ${MAX_UPSERT_BATCH_SIZE}`);
  }

  if (overlapCharacters >= maxCharacters) {
    throw new IngestionError('RAG_CHUNK_OVERLAP_CHARACTERS must be smaller than RAG_CHUNK_MAX_CHARACTERS');
  }

  return { sourceRoot, maxCharacters, overlapCharacters, batchSize };
}

function isWithinDirectory(root: string, candidate: string): boolean {
  const relativePath = path.relative(root, candidate);
  return relativePath === '' || (
    relativePath !== '..' &&
    !relativePath.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relativePath)
  );
}

/** Resolve and validate a file reference against the configured root, including symlinks. */
export async function resolveApprovedSourcePath(
  source: NormalizedKnowledgeSource,
  configuredRoot: string
): Promise<string> {
  if (source.locationKind !== 'file') {
    throw new IngestionError('Unsupported source location kind; only file sources are supported');
  }
  if (!SUPPORTED_SOURCE_TYPES.has(source.sourceType)) {
    throw new IngestionError('Unsupported knowledge source type');
  }
  if (!source.locationReference.trim()) {
    throw new IngestionError('Source file reference is empty');
  }

  const extension = path.extname(source.locationReference).toLowerCase();
  if (!SUPPORTED_TEXT_EXTENSIONS.has(extension)) {
    throw new IngestionError('Unsupported text file format; use .txt or .md');
  }

  let root: string;
  try {
    root = await realpath(path.resolve(configuredRoot));
  } catch {
    throw new IngestionError('Configured source root is unavailable');
  }
  const requestedPath = path.resolve(root, source.locationReference);
  if (!isWithinDirectory(root, requestedPath)) {
    throw new IngestionError('Source file is outside the configured ingestion root');
  }

  let resolvedPath: string;
  try {
    resolvedPath = await realpath(requestedPath);
  } catch {
    throw new IngestionError('Approved source file is unavailable');
  }
  if (!isWithinDirectory(root, resolvedPath)) {
    throw new IngestionError('Resolved source file is outside the configured ingestion root');
  }

  try {
    if (!(await stat(resolvedPath)).isFile()) {
      throw new IngestionError('Approved source location is not a file');
    }
  } catch (error) {
    if (error instanceof IngestionError) throw error;
    throw new IngestionError('Approved source file could not be inspected');
  }

  return resolvedPath;
}

/** Keep the first occurrence so duplicate content retains deterministic ordering metadata. */
export function deduplicateChunks(
  source: NormalizedKnowledgeSource,
  chunks: TextChunk[]
): Array<{ chunk: TextChunk; chunkId: string }> {
  const seen = new Set<string>();
  const unique: Array<{ chunk: TextChunk; chunkId: string }> = [];

  for (const chunk of chunks) {
    const metadata = createChunkMetadata(source, chunk);
    if (seen.has(metadata.chunkId)) continue;
    seen.add(metadata.chunkId);
    unique.push({ chunk, chunkId: metadata.chunkId });
  }

  return unique;
}

export function validateEmbeddingVectors(vectors: number[][], expectedCount: number): void {
  if (vectors.length !== expectedCount) {
    throw new IngestionError('Embedding result count did not match the submitted chunk count');
  }

  for (const vector of vectors) {
    if (!Array.isArray(vector) || vector.length === 0 || !vector.every(Number.isFinite)) {
      throw new IngestionError('Embedding provider returned an invalid vector');
    }
  }
}

async function ingestSource(
  source: NormalizedKnowledgeSource,
  config: IngestionConfig,
  adapters: IngestionAdapters
): Promise<SourceResult> {
  let stage = 'source validation';
  let attemptedChunks = 0;
  let upsertedChunks = 0;
  try {
    const filePath = await resolveApprovedSourcePath(source, config.sourceRoot);
    stage = 'file read';
    let content: string;
    try {
      content = await readFile(filePath, 'utf8');
    } catch {
      throw new IngestionError('Approved source file could not be read');
    }
    if (!content.trim()) throw new IngestionError('Approved source file is empty');

    stage = 'chunking';
    const chunks = chunkText(content, {
      maxCharacters: config.maxCharacters,
      overlapCharacters: config.overlapCharacters,
    });
    if (chunks.length === 0) throw new IngestionError('Approved source produced no chunks');

    const uniqueChunks = deduplicateChunks(source, chunks);
    if (uniqueChunks.length === 0) throw new IngestionError('Approved source produced no unique chunks');
    attemptedChunks = uniqueChunks.length;

    for (let start = 0; start < uniqueChunks.length; start += config.batchSize) {
      const batchNumber = Math.floor(start / config.batchSize) + 1;
      const chunkBatch = uniqueChunks.slice(start, start + config.batchSize);

      stage = `embedding batch ${batchNumber}`;
      const embeddings = await adapters.embedTexts(chunkBatch.map(({ chunk }) => chunk.text));
      validateEmbeddingVectors(
        embeddings.map(({ vector }) => vector),
        chunkBatch.length
      );

      stage = `vector construction batch ${batchNumber}`;
      const vectors: PineconeVector[] = chunkBatch.map(({ chunk, chunkId }, index) => {
        const metadata = createChunkMetadata(source, chunk);
        return {
          id: chunkId,
          values: embeddings[index].vector,
          metadata: toPineconeMetadata(metadata, chunk.text),
        };
      });

      stage = `Pinecone upsert batch ${batchNumber}`;
      const result = await adapters.upsertVectors(vectors);
      if (result.upsertedCount !== vectors.length) {
        throw new IngestionError('Pinecone upsert count did not match the submitted batch size');
      }
      upsertedChunks += result.upsertedCount;
    }

    return { sourceId: source.sourceId, success: true, attemptedChunks, upsertedChunks };
  } catch (error) {
    const reason = error instanceof IngestionError ? error.message : `${stage} failed`;
    console.error(
      `Source ${source.sourceId} failed at ${stage}: ${reason}. ` +
        `Attempted ${attemptedChunks} chunk(s); successfully upserted ${upsertedChunks}.`
    );
    return {
      sourceId: source.sourceId,
      success: false,
      attemptedChunks,
      upsertedChunks,
      failureStage: stage,
    };
  }
}

export async function runKnowledgeIngestion(adapters: IngestionAdapters = sharedAdapters): Promise<number> {
  const sources = mapApprovedSources();
  if (sources.length === 0) {
    console.log('No approved knowledge sources are registered; nothing was ingested.');
    return 0;
  }

  // Validate configuration before reading the first source or contacting providers.
  const config = loadConfig();
  const results: SourceResult[] = [];
  for (const source of sources) {
    results.push(await ingestSource(source, config, adapters));
  }

  const successful = results.filter(({ success }) => success).length;
  const failed = results.length - successful;
  const attemptedChunks = results.reduce((total, result) => total + result.attemptedChunks, 0);
  const upsertedChunks = results.reduce((total, result) => total + result.upsertedChunks, 0);
  console.log(
    `Knowledge ingestion finished: ${successful} source(s) succeeded, ${failed} failed; ` +
      `${attemptedChunks} chunk(s) attempted, ${upsertedChunks} successfully upserted.`
  );
  return failed === 0 ? 0 : 1;
}

if (require.main === module) {
  runKnowledgeIngestion()
    .then((exitCode) => {
      process.exitCode = exitCode;
    })
    .catch((error: unknown) => {
      const reason = error instanceof IngestionError ? error.message : 'unexpected startup error';
      console.error(`Knowledge ingestion could not start: ${reason}.`);
      process.exitCode = 1;
    });
}
