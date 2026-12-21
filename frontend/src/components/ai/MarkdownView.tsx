import { useEffect, useId, useRef } from 'react';
import { normalizeAiMarkdown } from '@/components/ai/normalizeAiMarkdown';

interface MarkdownViewProps {
  content: string;
  streaming?: boolean;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInline(value: string): string {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, '<code class="rounded bg-matte px-1.5 py-0.5 text-[0.85em] text-lime">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g,
      '<a href="$2" class="text-lime underline underline-offset-2">$1</a>'
    );
}

function renderMarkdown(content: string, streaming: boolean): string {
  const lines = normalizeAiMarkdown(content).split('\n');
  const html: string[] = [];
  let index = 0;
  let inList: 'ul' | 'ol' | null = null;

  const closeList = () => {
    if (inList) {
      html.push(inList === 'ul' ? '</ul>' : '</ol>');
      inList = null;
    }
  };

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();
    const fence = trimmed.match(/^```(\w+)?\s*$/);
    if (fence) {
      closeList();
      const language = fence[1] ?? '';
      const block: string[] = [];
      index += 1;
      let closed = false;
      while (index < lines.length) {
        if (lines[index].trim().startsWith('```')) {
          closed = true;
          break;
        }
        block.push(lines[index]);
        index += 1;
      }
      const code = block.join('\n');
      if (language === 'mermaid' && closed && !streaming) {
        html.push(`<div class="mermaid my-4 overflow-x-auto rounded-2xl border border-line bg-matte p-4">${escapeHtml(code)}</div>`);
      } else {
        html.push(
          `<pre class="my-4 overflow-x-auto rounded-2xl border border-line bg-matte p-4 text-sm text-warm"><code>${escapeHtml(code)}</code></pre>`
        );
      }
      if (closed) {
        index += 1;
      }
      continue;
    }

    if (!trimmed) {
      closeList();
      index += 1;
      continue;
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      const tag = level === 1 ? 'h2' : level === 2 ? 'h3' : 'h4';
      html.push(`<${tag} class="mt-4 font-display text-xl text-warm">${renderInline(heading[2])}</${tag}>`);
      index += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      closeList();
      html.push('<hr class="my-4 border-line" />');
      index += 1;
      continue;
    }

    const quote = trimmed.match(/^>\s?(.*)$/);
    if (quote) {
      closeList();
      html.push(`<blockquote class="my-3 border-l-2 border-lime pl-3 text-muted">${renderInline(quote[1])}</blockquote>`);
      index += 1;
      continue;
    }

    const unordered = trimmed.match(/^[-*]\s+(.*)$/);
    if (unordered) {
      if (inList !== 'ul') {
        closeList();
        html.push('<ul class="my-3 grid list-disc gap-1 pl-5">');
        inList = 'ul';
      }
      html.push(`<li>${renderInline(unordered[1])}</li>`);
      index += 1;
      continue;
    }

    const ordered = trimmed.match(/^\d+\.\s+(.*)$/);
    if (ordered) {
      if (inList !== 'ol') {
        closeList();
        html.push('<ol class="my-3 grid list-decimal gap-1 pl-5">');
        inList = 'ol';
      }
      html.push(`<li>${renderInline(ordered[1])}</li>`);
      index += 1;
      continue;
    }

    closeList();
    html.push(`<p class="my-2 leading-7">${renderInline(trimmed)}</p>`);
    index += 1;
  }

  closeList();
  return html.join('');
}

async function loadMermaid(): Promise<{ initialize: (config: Record<string, unknown>) => void; run: (config: { nodes: NodeListOf<Element> }) => Promise<void> } | null> {
  const existing = (window as Window & { mermaid?: { initialize: (config: Record<string, unknown>) => void; run: (config: { nodes: NodeListOf<Element> }) => Promise<void> } }).mermaid;
  if (existing) return existing;

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Mermaid failed to load'));
    document.head.appendChild(script);
  });

  return (window as Window & { mermaid?: { initialize: (config: Record<string, unknown>) => void; run: (config: { nodes: NodeListOf<Element> }) => Promise<void> } }).mermaid ?? null;
}

export function MarkdownView({ content, streaming = false }: MarkdownViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const renderId = useId();

  useEffect(() => {
    if (!rootRef.current || streaming) return;
    const nodes = rootRef.current.querySelectorAll('.mermaid');
    if (nodes.length === 0) return;

    let cancelled = false;
    void loadMermaid()
      .then(async (mermaid) => {
        if (!mermaid || cancelled) return;
        mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'strict' });
        nodes.forEach((node, index) => {
          node.removeAttribute('data-processed');
          node.id = `mermaid-${renderId.replace(/:/g, '')}-${index}`;
        });
        await mermaid.run({ nodes });
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [content, renderId, streaming]);

  return (
    <div
      ref={rootRef}
      className="text-sm text-warm [&_a]:break-all"
      dangerouslySetInnerHTML={{
        __html:
          renderMarkdown(content, streaming) +
          (streaming ? '<span class="ml-1 inline-block h-4 w-1 animate-pulse bg-lime align-middle"></span>' : ''),
      }}
    />
  );
}
