import { Bot, Check, Copy, MessageSquarePlus, Mic, Pencil, SendHorizontal, Sparkles, Square, UserRound } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MarkdownView } from '@/components/ai/MarkdownView';
import { normalizeAiMarkdown } from '@/components/ai/normalizeAiMarkdown';
import { Button } from '@/components/ui/Button';
import { FormError } from '@/components/ui/FormError';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError, apiRequest, apiStream, authHeaders } from '@/services/api';
import { cn } from '@/utils/cn';

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatTurn[];
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const STORAGE_KEY = 'talento.chat.academy-assistant';
const SUGGESTIONS = [
  'How does admission approval work for my application?',
  'Which of my courses are currently active?',
  'What assignments are still pending for me?',
  'How should I prepare for the next quiz?',
];

function readConversations(): ChatConversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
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

function getSpeechRecognition(): SpeechRecognitionLike | null {
  const speechWindow = window as Window & {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Constructor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  return Constructor ? new Constructor() : null;
}

export function AcademyAssistantPage() {
  const { token, user } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>(() => readConversations());
  const [activeId, setActiveId] = useState<string | null>(conversations[0]?.id ?? null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [streamed, setStreamed] = useState('');
  const [copiedKey, setCopiedKey] = useState<string>();
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [listening, setListening] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const active = useMemo(
    () => conversations.find((item) => item.id === activeId) ?? null,
    [activeId, conversations]
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations.slice(0, 40)));
  }, [conversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [active?.messages.length, streamed, loading]);

  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

  const startNewChat = () => {
    setActiveId(null);
    setDraft('');
    setError(undefined);
    setStreamed('');
    setEditingIndex(null);
  };

  const copyText = async (key: string, value: string) => {
    const markCopied = () => {
      setCopiedKey(key);
      setError(undefined);
      window.setTimeout(() => setCopiedKey((current) => (current === key ? undefined : current)), 1600);
    };
    try {
      await navigator.clipboard.writeText(value);
      markCopied();
      return;
    } catch {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      const copied = document.execCommand('copy');
      area.remove();
      if (copied) {
        markCopied();
        return;
      }
      setError('The message could not be copied.');
    }
  };

  const sendMessage = async (preset?: string, options?: { history?: ChatTurn[]; conversationId?: string; title?: string }) => {
    const message = (preset ?? draft).trim();
    if (message.length < 2) {
      setError('Enter a question or greeting.');
      return;
    }

    setLoading(true);
    setError(undefined);
    setDraft('');
    setEditingIndex(null);

    const conversationId = options?.conversationId ?? active?.id ?? `chat_${Date.now()}`;
    const history = options?.history ?? active?.messages ?? [];
    const pending: ChatConversation = {
      id: conversationId,
      title: options?.title ?? active?.title ?? message.slice(0, 72),
      updatedAt: new Date().toISOString(),
      messages: [...history, { role: 'user', content: message }],
    };

    setConversations((current) => [pending, ...current.filter((item) => item.id !== conversationId)]);
    setActiveId(conversationId);

    try {
      const payload = { message, conversationId, history: history.slice(-12) };
      let data: Record<string, unknown>;
      try {
        data = await apiStream<Record<string, unknown>>(
          '/api/ai/academy-assistant/stream',
          {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
          },
          { onToken: (text) => setStreamed(normalizeAiMarkdown(text) || text) }
        );
      } catch (streamError) {
        if (!(streamError instanceof ApiError) || streamError.status === 401 || streamError.status === 403) {
          throw streamError;
        }
        data = await apiRequest<Record<string, unknown>>('/api/ai/academy-assistant', {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify(payload),
        });
      }
      const reply =
        typeof data.answer === 'string'
          ? normalizeAiMarkdown(data.answer) || data.answer
          : 'I could not find an approved academy source for that question.';
      setConversations((current) => [
        {
          ...pending,
          updatedAt: new Date().toISOString(),
          messages: [...pending.messages, { role: 'assistant', content: reply }],
        },
        ...current.filter((item) => item.id !== conversationId),
      ]);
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

  const saveEditedQuestion = async (index: number) => {
    if (!active) return;
    const message = editDraft.trim();
    if (message.length < 2) {
      setError('Enter a question or greeting.');
      return;
    }
    await sendMessage(message, {
      history: active.messages.slice(0, index),
      conversationId: active.id,
      title: index === 0 ? message.slice(0, 72) : active.title,
    });
  };

  const toggleListening = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = getSpeechRecognition();
    if (!recognition) {
      setError('Voice questions need a browser that supports speech recognition.');
      return;
    }
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? '')
        .join(' ')
        .trim();
      if (transcript) setDraft(transcript);
    };
    recognition.onerror = () => {
      setListening(false);
      setError('The voice question could not be heard. Try again or type the question.');
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setError(undefined);
    setListening(true);
    recognition.start();
  };

  return (
    <div className="flex min-h-[calc(100vh-9rem)] flex-col">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Student</p>
          <h1 className="mt-2 font-display text-4xl">Academy Assistant</h1>
          <p className="mt-2 max-w-2xl text-muted">
            Chat normally, ask for detailed explanations, code, or diagrams, and use your own student record in every answer.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-line bg-charcoal px-4 py-2 text-sm text-mint">
          <span className="h-2 w-2 rounded-full bg-lime" />
          Online for {user?.name ?? 'you'}
        </div>
      </div>

      <div className="grid min-h-[68vh] flex-1 overflow-hidden rounded-[32px] border border-line bg-charcoal shadow-[0_24px_80px_rgba(0,0,0,0.28)] lg:grid-cols-[280px_1fr]">
        <aside className="border-b border-line bg-olive/40 p-4 lg:border-b-0 lg:border-r">
          <Button className="w-full" icon={<MessageSquarePlus className="h-4 w-4" />} onClick={startNewChat}>
            New chat
          </Button>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-muted">History</p>
          <div className="mt-3 grid max-h-[52vh] gap-2 overflow-y-auto">
            {conversations.length === 0 ? <p className="rounded-2xl border border-dashed border-line px-3 py-4 text-sm text-muted">Your questions will collect here.</p> : null}
            {conversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                onClick={() => {
                  setActiveId(conversation.id);
                  setStreamed('');
                  setError(undefined);
                  setEditingIndex(null);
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

        <section className="flex min-h-[68vh] flex-col">
          <div className="flex items-center gap-3 border-b border-line px-5 py-4">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-lime text-matte">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl">Talento study chat</h2>
              <p className="text-sm text-muted">Signed in as {user?.name ?? 'student'}. Answers use your authorized academy record.</p>
            </div>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6 md:px-8">
            {!active && !loading ? (
              <div className="mx-auto max-w-2xl rounded-[28px] border border-line bg-olive/50 p-6 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-lime text-matte">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-2xl">Ask anything about your academy work</h3>
                <p className="mt-2 text-sm text-muted">Say hello, ask a study question, or start with a suggestion.</p>
                <div className="mt-5 grid gap-2 text-left">
                  {SUGGESTIONS.map((suggestion) => (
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
              </div>
            ) : null}

            {active?.messages.map((message, index) => {
              const copyKey = `${active.id}-${index}`;
              return (
                <div key={`${message.role}-${index}`} className={cn('flex gap-3', message.role === 'user' ? 'justify-end' : 'justify-start')}>
                  {message.role === 'assistant' ? (
                    <div className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime text-matte">
                      <Bot className="h-4 w-4" />
                    </div>
                  ) : null}
                  <div className={cn('max-w-[80%]', message.role === 'user' ? 'items-end' : 'items-start', 'grid gap-2')}>
                    <div
                      className={cn(
                        'rounded-[24px] px-4 py-3 shadow-sm',
                        message.role === 'user' ? 'rounded-br-md bg-lime text-matte' : 'rounded-bl-md border border-line bg-olive'
                      )}
                    >
                      {editingIndex === index && message.role === 'user' ? (
                        <div className="grid gap-2">
                          <textarea
                            value={editDraft}
                            onChange={(event) => setEditDraft(event.target.value)}
                            rows={3}
                            className="w-full resize-none rounded-2xl border border-matte/20 bg-matte/10 px-3 py-2 text-sm text-matte"
                          />
                          <div className="flex gap-2">
                            <Button size="sm" loading={loading} onClick={() => void saveEditedQuestion(index)}>
                              Save and regenerate
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setEditingIndex(null)}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : message.role === 'assistant' ? (
                        <MarkdownView content={message.content} />
                      ) : (
                        <p className="text-sm leading-6">{message.content}</p>
                      )}
                    </div>
                    {editingIndex === index ? null : (
                      <div className={cn('flex gap-2', message.role === 'user' ? 'justify-end' : 'justify-start')}>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:border-lime hover:text-lime"
                          onClick={() => void copyText(copyKey, message.content)}
                        >
                          {copiedKey === copyKey ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedKey === copyKey ? 'Copied' : 'Copy'}
                        </button>
                        {message.role === 'user' ? (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:border-lime hover:text-lime"
                            onClick={() => {
                              setEditingIndex(index);
                              setEditDraft(message.content);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        ) : null}
                      </div>
                    )}
                  </div>
                  {message.role === 'user' ? (
                    <div className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-olive text-warm">
                      <UserRound className="h-4 w-4" />
                    </div>
                  ) : null}
                </div>
              );
            })}

            {loading ? (
              <div className="flex gap-3">
                <div className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime text-matte">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="max-w-[80%] rounded-[24px] rounded-bl-md border border-line bg-olive px-4 py-3">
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
            <div ref={bottomRef} />
          </div>

          <form
            className="border-t border-line bg-matte/40 p-4 md:px-6"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
            <div className="flex items-end gap-2 rounded-[28px] border border-line bg-charcoal p-2">
              <label className="sr-only" htmlFor="academy-assistant-composer">
                Message
              </label>
              <textarea
                id="academy-assistant-composer"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={listening ? 'Listening... speak your question' : 'Ask about admissions, courses, assignments, quizzes, or code...'}
                rows={2}
                className="min-h-14 w-full flex-1 resize-none bg-transparent px-3 py-3 text-sm text-warm placeholder:text-muted focus:outline-none"
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void sendMessage();
                  }
                }}
              />
              <Button
                type="button"
                variant={listening ? 'primary' : 'icon'}
                icon={listening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                aria-label={listening ? 'Stop voice question' : 'Ask by voice'}
                onClick={toggleListening}
              >
                {listening ? 'Stop voice' : 'Ask by voice'}
              </Button>
              <Button type="submit" loading={loading} icon={<SendHorizontal className="h-4 w-4" />} aria-label="Send question">
                Send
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
