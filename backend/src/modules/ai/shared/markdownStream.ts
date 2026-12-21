import { streamChatCompletion, LlmChatMessage } from '../../../integrations/llm.client';
import { splitMarkdownAndMeta, visibleStreamingMarkdown } from './aiJson';

export async function collectMarkdownStream(options: {
  messages: LlmChatMessage[];
  temperature: number;
  maxTokens: number;
  onToken: (visibleMarkdown: string) => void;
}): Promise<{ markdown: string; meta: Record<string, unknown> }> {
  let buffer = '';
  let lastVisible = '';

  for await (const delta of streamChatCompletion({
    temperature: options.temperature,
    maxTokens: options.maxTokens,
    messages: options.messages,
  })) {
    buffer += delta;
    const visible = visibleStreamingMarkdown(buffer);
    if (visible !== lastVisible) {
      lastVisible = visible;
      options.onToken(visible);
    }
  }

  const parsed = splitMarkdownAndMeta(buffer);
  if (parsed.markdown && parsed.markdown !== lastVisible) {
    options.onToken(parsed.markdown);
  }
  return parsed;
}
