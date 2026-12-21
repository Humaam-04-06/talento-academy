export function normalizeAiMarkdown(value: string): string {
  let text = value.replace(/\r\n/g, '\n').trim();
  if (!text) {
    return '';
  }

  if (text.startsWith('{') && (/"reply"\s*:/.test(text) || /"answer"\s*:/.test(text))) {
    try {
      const parsed = JSON.parse(text) as { reply?: unknown; answer?: unknown };
      const nested =
        (typeof parsed.reply === 'string' && parsed.reply) ||
        (typeof parsed.answer === 'string' && parsed.answer) ||
        '';
      if (nested) {
        text = nested.replace(/\r\n/g, '\n').trim();
      }
    } catch {
      const match = text.match(/"(?:reply|answer)"\s*:\s*"((?:\\.|[^"\\])*)"/);
      if (match?.[1]) {
        try {
          text = (JSON.parse(`"${match[1]}"`) as string).replace(/\r\n/g, '\n').trim();
        } catch {
          text = match[1].replace(/\r\n/g, '\n').trim();
        }
      }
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
