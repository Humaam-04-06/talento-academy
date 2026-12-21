import { AppError } from '../../../utils/apiResponse';

export const AI_META_MARKER = '<<<TALENTO_META>>>';

export function parseJsonObjectOrFallback(content: string, fallbackKey: string): Record<string, unknown> {
  try {
    return parseJsonObject(content, 'AI_INVALID_STRUCTURED_OUTPUT');
  } catch {
    const extracted = extractJsonStringField(content, fallbackKey);
    return { [fallbackKey]: extracted || content.trim() };
  }
}

function tryParseObject(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function parseJsonObject(content: string, code: string): Record<string, unknown> {
  const trimmed = content.trim();
  const direct = tryParseObject(trimmed);
  if (direct) {
    return direct;
  }

  const wrapped = trimmed.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
  if (wrapped?.[1]) {
    const parsedWrapped = tryParseObject(wrapped[1].trim());
    if (parsedWrapped) {
      return parsedWrapped;
    }
  }

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) {
    const parsedSlice = tryParseObject(trimmed.slice(start, end + 1));
    if (parsedSlice) {
      return parsedSlice;
    }
  }

  throw new AppError('The AI provider returned invalid structured output', 502, code);
}

export function extractJsonStringField(content: string, key: string): string {
  const pattern = new RegExp(`"${key}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`);
  const match = content.match(pattern);
  if (!match?.[1]) {
    return '';
  }

  try {
    return JSON.parse(`"${match[1]}"`) as string;
  } catch {
    return match[1];
  }
}

export function normalizeMarkdownText(value: string): string {
  let text = value.replace(/\r\n/g, '\n').trim();
  if (!text) {
    return '';
  }

  if (text.startsWith('{') && (/"reply"\s*:/.test(text) || /"answer"\s*:/.test(text))) {
    const parsed = tryParseObject(text);
    const nested =
      (typeof parsed?.reply === 'string' && parsed.reply) ||
      (typeof parsed?.answer === 'string' && parsed.answer) ||
      extractJsonStringField(text, 'reply') ||
      extractJsonStringField(text, 'answer');
    if (nested) {
      text = nested.replace(/\r\n/g, '\n').trim();
    }
  }

  const realNewlines = (text.match(/\n/g) ?? []).length;
  const literalNewlines = (text.match(/\\n/g) ?? []).length;
  if (literalNewlines > 0 && literalNewlines >= realNewlines) {
    text = text
      .replace(/\\r\\n/g, '\n')
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/\\"/g, '"');
  }

  return text.replace(/\n{3,}/g, '\n\n').trim();
}

export function splitMarkdownAndMeta(content: string): { markdown: string; meta: Record<string, unknown> } {
  const markerIndex = content.indexOf(AI_META_MARKER);
  if (markerIndex < 0) {
    return {
      markdown: normalizeMarkdownText(content),
      meta: {},
    };
  }

  const markdown = normalizeMarkdownText(content.slice(0, markerIndex));
  const metaRaw = content.slice(markerIndex + AI_META_MARKER.length).trim();
  return {
    markdown,
    meta: metaRaw ? parseJsonObjectOrFallback(metaRaw, 'meta') : {},
  };
}

export function visibleStreamingMarkdown(buffer: string): string {
  const markerIndex = buffer.indexOf(AI_META_MARKER);
  if (markerIndex >= 0) {
    return buffer.slice(0, markerIndex);
  }

  for (let size = AI_META_MARKER.length - 1; size > 0; size -= 1) {
    if (buffer.endsWith(AI_META_MARKER.slice(0, size))) {
      return buffer.slice(0, -size);
    }
  }

  return buffer;
}

export function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function asMarkdown(value: unknown): string {
  return typeof value === 'string' ? normalizeMarkdownText(value) : '';
}

export function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map((item) => asString(item)).filter(Boolean);
}

export function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
