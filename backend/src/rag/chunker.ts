export interface TextChunkingOptions {
  maxCharacters: number;
  overlapCharacters: number;
}

export interface TextChunk {
  index: number;
  text: string;
}

const PARAGRAPH_BOUNDARY = /\r?\n[\t \r]*\r?\n/g;
const SENTENCE_BOUNDARY = /[.!?](?=\s|$)/g;
const WORD_BOUNDARY = /\s/g;

function validateOptions(options: TextChunkingOptions): void {
  if (typeof options !== 'object' || options === null) {
    throw new TypeError('options must be provided');
  }

  if (!Number.isInteger(options.maxCharacters) || options.maxCharacters <= 0) {
    throw new RangeError('maxCharacters must be a positive integer');
  }

  if (!Number.isInteger(options.overlapCharacters) || options.overlapCharacters < 0) {
    throw new RangeError('overlapCharacters must be a non-negative integer');
  }

  if (options.overlapCharacters >= options.maxCharacters) {
    throw new RangeError('overlapCharacters must be smaller than maxCharacters');
  }
}

function lastBoundary(
  text: string,
  pattern: RegExp,
  start: number,
  end: number,
  minimumLength: number
): number | undefined {
  const window = text.slice(start, end);
  let boundary: number | undefined;

  for (const match of window.matchAll(pattern)) {
    const matchIndex = match.index;
    const matchText = match[0];
    if (matchIndex === undefined || matchText === undefined) {
      continue;
    }

    const candidate = start + matchIndex + matchText.length;
    if (candidate - start >= minimumLength) {
      boundary = candidate;
    }
  }

  return boundary;
}

function findChunkEnd(text: string, start: number, maxCharacters: number): number {
  const hardEnd = Math.min(start + maxCharacters, text.length);
  if (hardEnd === text.length) {
    return hardEnd;
  }

  const minimumBoundaryLength = Math.ceil(maxCharacters / 2);
  const paragraphEnd = lastBoundary(
    text,
    PARAGRAPH_BOUNDARY,
    start,
    hardEnd,
    minimumBoundaryLength
  );
  if (paragraphEnd !== undefined) {
    return paragraphEnd;
  }

  const sentenceEnd = lastBoundary(
    text,
    SENTENCE_BOUNDARY,
    start,
    hardEnd,
    minimumBoundaryLength
  );
  if (sentenceEnd !== undefined) {
    return sentenceEnd;
  }

  const wordEnd = lastBoundary(
    text,
    WORD_BOUNDARY,
    start,
    hardEnd,
    minimumBoundaryLength
  );
  return wordEnd ?? hardEnd;
}

export function chunkText(text: string, options: TextChunkingOptions): TextChunk[] {
  validateOptions(options);

  const input = text.trim();
  if (!input) {
    return [];
  }

  const chunks: TextChunk[] = [];
  let start = 0;

  while (start < input.length) {
    const end = findChunkEnd(input, start, options.maxCharacters);
    const chunkText = input.slice(start, end).trim();

    if (chunkText) {
      chunks.push({ index: chunks.length, text: chunkText });
    }

    if (end >= input.length) {
      break;
    }

    const nextStart = end - options.overlapCharacters;
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
}
