import { MessageSquarePlus, SendHorizontal } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { MarkdownView } from '@/components/ai/MarkdownView';
import { normalizeAiMarkdown } from '@/components/ai/normalizeAiMarkdown';
import { Button } from '@/components/ui/Button';
import { FormError } from '@/components/ui/FormError';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError, apiRequest, apiStream, authHeaders } from '@/services/api';
import { cn } from '@/utils/cn';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatTurn[];
  extras?: Record<string, unknown>;
}

interface ChatWorkspaceProps {
  storageKey: string;
  title: string;
  description: string;
  endpoint: string;
  placeholder: string;
  requiresAuth?: boolean;
  minLength?: number;
  compact?: boolean;
  getReply: (data: Record<string, unknown>) => string;
  renderExtras?: (data: Record<string, unknown>) => ReactNode;
}

function readConversations(storageKey: string): ChatConversation[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatConversation[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((conversation) => ({
      ...conversation,
      messages: conversation.messages.map((message) =>
        message.role === 'assistant' ? { ...message, content: normalizeAiMarkdown(message.content) } : message
      ),
    }));
  } catch {
    return [];
  }
}

function writeConversations(storageKey: string, conversations: ChatConversation[]) {
  localStorage.setItem(storageKey, JSON.stringify(conversations.slice(0, 40)));
}

export function ChatWorkspace({
  storageKey,
  title,
  description,
  endpoint,
  placeholder,
  requiresAuth = false,
  minLength = 4,
  compact = false,
  getReply,
  renderExtras,
}: ChatWorkspaceProps) {
  const { token, isAuthenticated } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>(() => readConversations(storageKey));
  const [activeId, setActiveId] = useState<string | null>(conversations[0]?.id ?? null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [streamed, setStreamed] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const active = useMemo(
    () => conversations.find((item) => item.id === activeId) ?? null,
    [activeId, conversations]
  );

  useEffect(() => {
    writeConversations(storageKey, conversations);
  }, [conversations, storageKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [active?.messages.length, streamed, loading]);

  const startNewChat = () => {
    setActiveId(null);
    setDraft('');
    setError(undefined);
    setStreamed('');
  };

  const sendMessage = async () => {
    if (requiresAuth && !isAuthenticated) {
      setError('Sign in to use this assistant.');
      return;
    }
    const message = draft.trim();
    if (message.length < minLength) {
      setError('Enter a more specific question.');
      return;
    }

    setLoading(true);
    setError(undefined);
    setDraft('');

    const conversationId = active?.id ?? `chat_${Date.now()}`;
    const history = active?.messages ?? [];
    const pending: ChatConversation = {
      id: conversationId,
      title: active?.title ?? message.slice(0, 72),
      updatedAt: new Date().toISOString(),
      messages: [...history, { role: 'user', content: message }],
      extras: active?.extras,
    };

    setConversations((current) => [pending, ...current.filter((item) => item.id !== conversationId)]);
    setActiveId(conversationId);

    try {
      const payload = {
        message,
        conversationId,
        history: history.slice(-12),
      };
      let data: Record<string, unknown>;
      try {
        data = await apiStream<Record<string, unknown>>(
          `${endpoint}/stream`,
          {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
          },
          {
            onToken: (text) => setStreamed(normalizeAiMarkdown(text) || text),
          }
        );
      } catch (streamError) {
        if (!(streamError instanceof ApiError) || streamError.status === 401 || streamError.status === 403) {
          throw streamError;
        }
        data = await apiRequest<Record<string, unknown>>(endpoint, {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify(payload),
        });
      }
      const reply = normalizeAiMarkdown(getReply(data)) || getReply(data);
      const completed: ChatConversation = {
        ...pending,
        updatedAt: new Date().toISOString(),
        messages: [...pending.messages, { role: 'assistant', content: reply }],
        extras: data,
      };
      setConversations((current) => [completed, ...current.filter((item) => item.id !== conversationId)]);
      setStreamed('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'The academy AI service is unavailable right now.');
      setConversations((current) =>
        current.map((item) => (item.id === conversationId ? { ...item, messages: history } : item)).filter((item) => item.messages.length > 0)
      );
      setDraft(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn('overflow-hidden rounded-[28px] border border-line bg-charcoal', compact ? 'h-[28rem]' : 'min-h-[70vh]')}>
      <div className={cn('grid h-full', compact ? 'grid-cols-1' : 'lg:grid-cols-[240px_1fr]')}>
        {compact ? null : (
          <aside className="border-b border-line p-4 lg:border-b-0 lg:border-r">
            <Button className="w-full" variant="outline" icon={<MessageSquarePlus className="h-4 w-4" />} onClick={startNewChat}>
              New chat
            </Button>
            <div className="mt-4 grid max-h-[52vh] gap-2 overflow-y-auto">
              {conversations.length === 0 ? <p className="text-sm text-muted">Question history will appear here.</p> : null}
              {conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => {
                    setActiveId(conversation.id);
                    setStreamed('');
                    setError(undefined);
                  }}
                  className={cn(
                    'rounded-2xl px-3 py-3 text-left text-sm transition',
                    conversation.id === activeId ? 'bg-lime text-matte' : 'bg-olive text-warm hover:bg-matte'
                  )}
                >
                  <span className="line-clamp-2 font-medium">{conversation.title}</span>
                </button>
              ))}
            </div>
          </aside>
        )}

        <div className={cn('flex flex-col', compact ? 'min-h-0' : 'min-h-[28rem]')}>
          {compact ? null : (
            <div className="border-b border-line px-5 py-4">
              <h2 className="font-display text-2xl">{title}</h2>
              <p className="mt-1 text-sm text-muted">{description}</p>
            </div>
          )}

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 md:px-6">
            {requiresAuth && !isAuthenticated ? (
              <p className="rounded-2xl border border-line bg-olive px-4 py-3 text-sm text-muted">
                Sign in to continue.{' '}
                <Link to="/login" className="text-lime">
                  Login
                </Link>
              </p>
            ) : null}

            {!active && !loading ? (
              <p className="text-sm text-muted">Ask a question to start this conversation. Previous questions stay in history.</p>
            ) : null}

            {active?.messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={cn(
                  'max-w-[92%] rounded-[22px] px-4 py-3',
                  message.role === 'user' ? 'ml-auto bg-lime text-matte' : 'mr-auto border border-line bg-olive'
                )}
              >
                {message.role === 'assistant' ? <MarkdownView content={message.content} /> : <p className="text-sm">{message.content}</p>}
              </div>
            ))}

            {loading ? (
              <div className="mr-auto max-w-[92%] rounded-[22px] border border-line bg-olive px-4 py-3">
                {streamed ? <MarkdownView content={streamed} streaming /> : <p className="text-sm text-muted">Preparing a clear answer...</p>}
              </div>
            ) : null}

            {!loading && active?.extras && renderExtras ? renderExtras(active.extras) : null}
            <div ref={bottomRef} />
          </div>

          <form
            className="border-t border-line p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
            <div className="mx-auto flex w-full max-w-full items-end gap-3 md:w-[90%]">
              <label className="sr-only" htmlFor={`${storageKey}-composer`}>
                Message
              </label>
              <textarea
                id={`${storageKey}-composer`}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={placeholder}
                rows={compact ? 2 : 3}
                className="min-h-14 w-full flex-1 resize-none rounded-[22px] border border-line bg-olive/70 px-4 py-3 text-sm text-warm placeholder:text-muted focus:border-lime"
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void sendMessage();
                  }
                }}
              />
              <Button type="submit" loading={loading} icon={<SendHorizontal className="h-4 w-4" />} aria-label="Send question">
                Send
              </Button>
            </div>
            <div className="mx-auto mt-3 w-full md:w-[90%]">
              <FormError message={error} />
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
