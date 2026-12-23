import { Bot, MessageSquarePlus, SendHorizontal, Sparkles, UserRound } from 'lucide-react';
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
  suggestions?: string[];
  welcomeTitle?: string;
  welcomeDescription?: string;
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
  minLength = 1,
  compact = false,
  suggestions = [],
  welcomeTitle,
  welcomeDescription,
  getReply,
  renderExtras,
}: ChatWorkspaceProps) {
  const { token, isAuthenticated, user } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>(() => readConversations(storageKey));
  const [activeId, setActiveId] = useState<string | null>(conversations[0]?.id ?? null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [streamed, setStreamed] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  const active = useMemo(
    () => conversations.find((item) => item.id === activeId) ?? null,
    [activeId, conversations]
  );

  useEffect(() => {
    writeConversations(storageKey, conversations);
  }, [conversations, storageKey]);

  useEffect(() => {
    const composer = composerRef.current;
    if (!composer) return;
    composer.style.height = 'auto';
    composer.style.height = `${Math.min(composer.scrollHeight, 128)}px`;
  }, [draft]);

  const startNewChat = () => {
    setActiveId(null);
    setDraft('');
    setError(undefined);
    setStreamed('');
  };

  const sendMessage = async (preset?: string) => {
    if (requiresAuth && !isAuthenticated) {
      setError('Sign in to use this assistant.');
      return;
    }
    const message = (preset ?? draft).trim();
    if (message.length < minLength) {
      setError('Type a message to continue.');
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
    <div
      className={cn(
        'overflow-hidden border border-line bg-charcoal shadow-[0_24px_80px_rgba(0,0,0,0.28)]',
        compact ? 'h-[32rem] rounded-none border-0' : 'h-[calc(100dvh-8.5rem)] min-h-[28rem] rounded-[24px] sm:h-[calc(100dvh-11rem)] sm:min-h-[32rem] sm:rounded-[32px]'
      )}
    >
      <div className={cn('grid h-full min-h-0', compact ? 'grid-cols-1' : 'grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[272px_1fr] lg:grid-rows-1')}>
        {compact ? null : (
          <aside className="border-b border-line bg-olive/40 p-3 sm:p-4 lg:border-b-0 lg:border-r">
            <div className="flex items-center gap-2">
              <Button className="min-w-0 flex-1" icon={<MessageSquarePlus className="h-4 w-4" />} onClick={startNewChat}>
                New chat
              </Button>
              <Button
                variant="outline"
                className="lg:hidden"
                onClick={() => setHistoryOpen((current) => !current)}
              >
                {historyOpen ? 'Hide history' : 'History'}
              </Button>
            </div>
            <p className="mt-4 hidden text-xs font-semibold uppercase tracking-[0.16em] text-muted lg:block">History</p>
            <div className={cn('mt-3 max-h-40 gap-2 overflow-y-auto lg:max-h-[56vh]', historyOpen ? 'grid' : 'hidden lg:grid')}>
              {conversations.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line px-3 py-4 text-sm text-muted">Your chats will collect here.</p>
              ) : null}
              {conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => {
                    setActiveId(conversation.id);
                    setStreamed('');
                    setError(undefined);
                    setHistoryOpen(false);
                  }}
                  className={cn(
                    'rounded-2xl px-3 py-3 text-left transition',
                    conversation.id === activeId ? 'bg-lime text-matte' : 'bg-charcoal text-warm hover:bg-matte'
                  )}
                >
                  <span className="line-clamp-2 text-sm font-medium">{conversation.title}</span>
                  <span className={cn('mt-1 block text-xs', conversation.id === activeId ? 'text-matte/70' : 'text-muted')}>
                    {conversation.messages.length} messages
                  </span>
                </button>
              ))}
            </div>
          </aside>
        )}

        <section className="flex min-h-0 min-w-0 flex-col">
          {compact ? null : (
            <div className="flex items-center gap-3 border-b border-line px-3 py-3 sm:px-5 sm:py-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-lime text-matte sm:h-11 sm:w-11">
                <Bot className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-lg sm:text-xl">{title}</h2>
                <p className="line-clamp-2 text-xs text-muted sm:truncate sm:text-sm">{description}</p>
              </div>
              <div className="ml-auto hidden items-center gap-2 rounded-full border border-line bg-olive/50 px-3 py-1.5 text-xs text-mint sm:flex">
                <span className="h-2 w-2 rounded-full bg-lime" />
                Online
              </div>
            </div>
          )}

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4 sm:px-4 sm:py-6 md:px-8">
            {requiresAuth && !isAuthenticated ? (
              <p className="rounded-2xl border border-line bg-olive px-4 py-3 text-sm text-muted">
                Sign in to continue.{' '}
                <Link to="/login" className="text-lime">
                  Login
                </Link>
              </p>
            ) : null}

            {!active && !loading ? (
              <div className={cn('mx-auto text-center', compact ? 'max-w-sm pt-4' : 'max-w-2xl rounded-[24px] border border-line bg-olive/50 p-4 sm:rounded-[28px] sm:p-6')}>
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-lime text-matte">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className={cn('mt-4 font-display', compact ? 'text-xl' : 'text-xl sm:text-2xl')}>
                  {welcomeTitle ?? `Hi${user?.name ? `, ${user.name}` : ''}`}
                </h3>
                <p className="mt-2 text-sm text-muted">{welcomeDescription ?? 'Send a message to start chatting. Previous conversations stay in history.'}</p>
                {suggestions.length > 0 ? (
                  <div className="mt-5 grid gap-2 text-left">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        className="rounded-2xl border border-line bg-charcoal px-4 py-3 text-sm text-warm transition hover:border-lime"
                        onClick={() => void sendMessage(suggestion)}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {active?.messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={cn('flex gap-2 sm:gap-3', message.role === 'user' ? 'justify-end' : 'justify-start')}>
                {message.role === 'assistant' ? (
                  <div className="mt-1 hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-lime text-matte sm:grid">
                    <Bot className="h-4 w-4" />
                  </div>
                ) : null}
                <div
                  className={cn(
                    'max-w-[92%] rounded-[24px] px-3 py-3 shadow-sm sm:max-w-[80%] sm:px-4',
                    message.role === 'user' ? 'rounded-br-md bg-lime text-matte' : 'rounded-bl-md border border-line bg-olive'
                  )}
                >
                  {message.role === 'assistant' ? <MarkdownView content={message.content} /> : <p className="break-words text-sm leading-6">{message.content}</p>}
                </div>
                {message.role === 'user' ? (
                  <div className="mt-1 hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-olive text-warm sm:grid">
                    <UserRound className="h-4 w-4" />
                  </div>
                ) : null}
              </div>
            ))}

            {loading ? (
              <div className="flex gap-3">
                <div className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime text-matte">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="max-w-[92%] rounded-[24px] rounded-bl-md border border-line bg-olive px-3 py-3 sm:max-w-[80%] sm:px-4">
                  {streamed ? (
                    <MarkdownView content={streamed} streaming />
                  ) : (
                    <div className="flex items-center gap-1 py-1">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-lime" />
                      <span className="h-2 w-2 animate-pulse rounded-full bg-lime/70 [animation-delay:120ms]" />
                      <span className="h-2 w-2 animate-pulse rounded-full bg-lime/40 [animation-delay:240ms]" />
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {!loading && active?.extras && renderExtras ? renderExtras(active.extras) : null}
          </div>

          <form
            className="border-t border-line bg-matte/40 p-3 sm:p-4 md:px-6"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
              <div className="flex items-end gap-2 rounded-[22px] border border-line bg-charcoal p-2 transition focus-within:border-lime sm:rounded-[28px]">
              <label className="sr-only" htmlFor={`${storageKey}-composer`}>
                Message
              </label>
              <textarea
                id={`${storageKey}-composer`}
                ref={composerRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={placeholder}
                rows={1}
                className="h-11 max-h-32 min-h-11 w-full flex-1 resize-none overflow-y-auto bg-transparent px-3 py-2.5 text-sm leading-6 text-warm placeholder:text-muted placeholder:leading-6 outline-none focus:outline-none focus-visible:outline-none"
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void sendMessage();
                  }
                }}
              />
              <Button type="submit" loading={loading} icon={<SendHorizontal className="h-4 w-4" />} aria-label="Send message" className="shrink-0 px-3 sm:px-5">
                <span className="hidden sm:inline">Send</span>
              </Button>
            </div>
            <div className="mt-3">
              <FormError message={error} />
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
