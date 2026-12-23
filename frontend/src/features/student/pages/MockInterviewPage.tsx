import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Mic, MicOff, PhoneOff, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import {
  fetchInterviewSession,
  fetchInterviewSessions,
  sendInterviewTurn,
  startInterviewSession,
  type InterviewSessionRecord,
} from '@/services/interviewApi';
import { formatDateTime } from '@/utils/datetime';
import { errorMessage } from '@/utils/errors';
import { compactErrors, hasErrors, validateLength } from '@/utils/validation';

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
};

function getSpeechRecognition(): (new () => SpeechRecognitionLike) | null {
  const speechWindow = window as Window & {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
}

function speak(text: string, language: 'en' | 'ur') {
  if (!window.speechSynthesis || !text.trim()) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language === 'ur' ? 'ur-PK' : 'en-US';
  utterance.rate = 1;
  window.speechSynthesis.speak(utterance);
}

export function StudentMockInterviewPage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [interviewType, setInterviewType] = useState('technical');
  const [role, setRole] = useState('Junior full-stack developer');
  const [difficulty, setDifficulty] = useState('beginner');
  const [language, setLanguage] = useState('en');
  const [answer, setAnswer] = useState('');
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [activeSession, setActiveSession] = useState<InterviewSessionRecord | null>(null);
  const [selectedHistory, setSelectedHistory] = useState<InterviewSessionRecord | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef<HTMLDivElement | null>(null);

  const historyQuery = useQuery({
    queryKey: ['interview-sessions'],
    queryFn: () => fetchInterviewSessions(token),
  });

  const startMutation = useMutation({
    mutationFn: () =>
      startInterviewSession(
        { interviewType, role, difficulty, language },
        token
      ),
    onSuccess: (session) => {
      setActiveSession(session);
      setSelectedHistory(null);
      setAnswer('');
      setFormError(undefined);
      speak(session.turns.at(-1)?.content ?? session.currentQuestion, session.language);
      toast.success('Interview started', 'The interviewer will ask 20 questions, one at a time.');
    },
    onError: (error) => {
      const message = errorMessage(error, 'The mock interview could not be started.');
      setFormError(message);
      toast.error('Interview could not be started', message);
    },
  });

  const turnMutation = useMutation({
    mutationFn: (message: string) => sendInterviewTurn(activeSession!.id, message, token),
    onSuccess: async (session) => {
      setActiveSession(session);
      setAnswer('');
      const lastAssistant = [...session.turns].reverse().find((turn) => turn.role === 'assistant');
      if (lastAssistant) speak(lastAssistant.content, session.language);
      if (session.status === 'COMPLETED') {
        setSelectedHistory(session);
        await queryClient.invalidateQueries({ queryKey: ['interview-sessions'] });
        toast.success('Interview complete', 'Review the saved history, weak answers, and practice suggestions.');
      }
    },
    onError: (error) => {
      const message = errorMessage(error, 'The interviewer could not continue.');
      setFormError(message);
      toast.error('Answer could not be sent', message);
    },
  });

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: 'smooth' });
  }, [activeSession?.turns.length, turnMutation.isPending]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const inCall = Boolean(activeSession && activeSession.status === 'IN_PROGRESS');

  useEffect(() => {
    if (!inCall) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [inCall]);
  const progress = activeSession ? Math.round((activeSession.answeredCount / activeSession.questionCount) * 100) : 0;
  const review = selectedHistory?.result ? selectedHistory : activeSession?.status === 'COMPLETED' ? activeSession : null;

  const historyCards = useMemo(() => historyQuery.data ?? [], [historyQuery.data]);

  const leaveCall = () => {
    window.speechSynthesis?.cancel();
    setActiveSession(null);
  };

  const submitAnswer = () => {
    if (!answer.trim() || turnMutation.isPending) return;
    turnMutation.mutate(answer.trim());
  };

  const answerForm = (compact: boolean) => (
    <form
      className="grid shrink-0 gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        submitAnswer();
      }}
    >
      <Textarea
        id={compact ? 'interview-answer-mobile' : 'interview-answer-desktop'}
        label="Your answer"
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        placeholder="Type or speak your answer. You can also ask: please ask the questions in Urdu."
        className={compact ? 'min-h-20' : 'min-h-24 md:min-h-32'}
      />
      <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:gap-3">
        <Button type="submit" loading={turnMutation.isPending} className="w-full md:w-auto">
          Send answer
        </Button>
        <Button type="button" variant="outline" className="w-full md:w-auto" onClick={leaveCall}>
          <PhoneOff className="mr-2 h-4 w-4" />
          End for now
        </Button>
      </div>
    </form>
  );

  const toggleMic = () => {
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      toast.error('Microphone unavailable', 'Type your answer instead. Speech input is not supported in this browser.');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = new Recognition();
    recognition.lang = activeSession?.language === 'ur' ? 'ur-PK' : 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      setAnswer((current) => [current, transcript].filter(Boolean).join(' ').trim());
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Student"
        title="Mock Interview"
        description="Choose the interview setup, join a full-screen call, and answer 20 live questions. You can reply in any language, or ask the interviewer to switch to Urdu."
      />

      <form
        className="grid gap-4 rounded-[24px] border border-line bg-charcoal p-4 sm:rounded-[28px] sm:p-5 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const errors = compactErrors({
            role: validateLength(role, 3, 120, 'Enter a role of at least 3 characters.', 'Role cannot exceed 120 characters.'),
          });
          setFieldErrors(errors as Record<string, string>);
          if (hasErrors(errors)) return;
          startMutation.mutate();
        }}
      >
        <Select
          label="Interview type"
          value={interviewType}
          onChange={(event) => setInterviewType(event.target.value)}
          options={[
            { label: 'Technical', value: 'technical' },
            { label: 'Behavioral', value: 'behavioral' },
            { label: 'Mixed', value: 'mixed' },
          ]}
        />
        <Select
          label="Difficulty"
          value={difficulty}
          onChange={(event) => setDifficulty(event.target.value)}
          options={[
            { label: 'Beginner', value: 'beginner' },
            { label: 'Intermediate', value: 'intermediate' },
            { label: 'Advanced', value: 'advanced' },
          ]}
        />
        <Input label="Role" value={role} error={fieldErrors.role} onChange={(event) => setRole(event.target.value)} />
        <Select
          label="Starting language"
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          options={[
            { label: 'English', value: 'en' },
            { label: 'Urdu', value: 'ur' },
          ]}
        />
        <div className="md:col-span-2">
          <Button type="submit" loading={startMutation.isPending} className="w-full sm:w-auto">
            Start full-screen interview
          </Button>
        </div>
      </form>

      {review?.result ? (
        <section className="mt-6 rounded-[24px] border border-line bg-olive p-4 sm:rounded-[28px] sm:p-5">
          <h2 className="font-display text-2xl">Interview review</h2>
          <p className="mt-2 text-sm text-muted">
            {review.role} · {review.interviewType} · {formatDateTime(review.createdAt)}
          </p>
          <p className="mt-3 text-sm text-warm">{review.result.overallEvaluation}</p>
          <p className="mt-3 text-sm text-mint">
            Score {review.result.totalScore}/{review.result.maximumScore}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="font-semibold">Strengths</p>
              <ul className="mt-2 list-disc pl-5 text-sm text-muted">
                {review.result.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold">What needs work</p>
              <ul className="mt-2 list-disc pl-5 text-sm text-muted">
                {review.result.weaknesses.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold">Practice next</p>
              <ul className="mt-2 list-disc pl-5 text-sm text-muted">
                {[...review.result.suggestions, ...review.result.practiceAreas].map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
          {review.result.weakAnswers.length > 0 ? (
            <div className="mt-5 grid gap-3">
              <p className="font-semibold">Answers to revisit</p>
              {review.result.weakAnswers.map((item) => (
                <article key={`${item.question}-${item.answer}`} className="rounded-2xl border border-line bg-charcoal p-4">
                  <p className="text-sm font-semibold text-warm">{item.question}</p>
                  <p className="mt-2 text-sm text-muted">Your answer: {item.answer}</p>
                  <p className="mt-2 text-sm text-mint">{item.feedback}</p>
                </article>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="mt-6 rounded-[24px] border border-line bg-charcoal p-4 sm:rounded-[28px] sm:p-5">
        <h2 className="font-display text-2xl">Saved interview history</h2>
        {historyQuery.isLoading ? <p className="mt-3 text-sm text-muted">Loading saved interviews...</p> : null}
        {historyCards.length === 0 && !historyQuery.isLoading ? (
          <p className="mt-3 text-sm text-muted">Completed interviews will appear here with their suggestions.</p>
        ) : null}
        <div className="mt-4 grid gap-3">
          {historyCards.map((session) => (
            <button
              key={session.id}
              type="button"
              className="rounded-2xl border border-line px-4 py-3 text-left hover:border-lime/50"
              onClick={async () => {
                const latest = await fetchInterviewSession(session.id, token);
                setSelectedHistory(latest);
                if (latest.status === 'IN_PROGRESS') {
                  setActiveSession(latest);
                }
              }}
            >
              <p className="font-semibold">{session.role}</p>
              <p className="mt-1 break-words text-sm text-muted">
                {session.interviewType} · {session.answeredCount}/{session.questionCount} answers · {session.status === 'COMPLETED' ? 'Completed' : 'In progress'} · {formatDateTime(session.createdAt)}
              </p>
            </button>
          ))}
        </div>
      </section>

      <div className="mt-4">
        <FormError message={formError} />
      </div>

      {inCall && activeSession
        ? createPortal(
            <div className="fixed inset-0 z-[80] flex h-[100dvh] flex-col overflow-hidden bg-matte text-warm">
              <header className="shrink-0 border-b border-line px-4 py-3 md:px-8 md:py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lime md:text-xs md:tracking-[0.18em]">
                      Live mock interview
                    </p>
                    <h2 className="mt-1 break-words font-display text-lg leading-tight md:text-2xl">{activeSession.role}</h2>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={leaveCall}
                  >
                    Leave call
                  </Button>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-line px-3 py-1 text-xs">
                    Question {Math.min(activeSession.answeredCount + 1, activeSession.questionCount)} / {activeSession.questionCount}
                  </span>
                  <span className="rounded-full border border-line px-3 py-1 text-xs capitalize">
                    {activeSession.language === 'ur' ? 'Urdu' : 'English'}
                  </span>
                </div>
              </header>
              <div className="h-1 shrink-0 bg-olive">
                <div className="h-full bg-lime transition-all" style={{ width: `${progress}%` }} />
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 md:gap-4 md:p-4 lg:grid lg:grid-cols-[1.1fr_0.9fr] lg:overflow-hidden lg:p-8">
                <section className="flex shrink-0 flex-col rounded-[24px] border border-line bg-charcoal p-4 md:rounded-[32px] md:p-6 lg:min-h-0 lg:overflow-y-auto">
                  <div className="flex items-start gap-3 md:items-center md:gap-4">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-lime text-base font-semibold text-matte md:h-16 md:w-16 md:text-xl">
                      AI
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xl md:text-3xl">Talento interviewer</p>
                      <p className="mt-1 text-sm text-muted">
                        {turnMutation.isPending
                          ? 'Listening to your answer and preparing the next question...'
                          : 'Stay with the current question. You can answer in any language.'}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 break-words font-display text-xl leading-snug md:mt-8 md:text-3xl lg:text-4xl">
                    {activeSession.currentQuestion}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2 md:mt-auto md:flex md:flex-wrap md:gap-3 md:pt-8">
                    <Button
                      variant="outline"
                      className="w-full px-3 text-xs md:w-auto md:px-5 md:text-sm"
                      onClick={() => speak(activeSession.currentQuestion, activeSession.language)}
                    >
                      <Volume2 className="h-4 w-4" />
                      Repeat
                    </Button>
                    <Button variant="outline" className="w-full px-3 text-xs md:w-auto md:px-5 md:text-sm" onClick={toggleMic}>
                      {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                      {listening ? 'Stop mic' : 'Speak'}
                    </Button>
                  </div>
                </section>
                <section className="flex min-h-0 flex-1 flex-col rounded-[24px] border border-line bg-olive/40 p-4 md:rounded-[32px] md:p-5">
                  <div ref={transcriptRef} className="min-h-[8rem] flex-1 space-y-3 overflow-y-auto pr-1 lg:min-h-0">
                    {activeSession.turns.map((turn, index) => (
                      <div
                        key={`${turn.role}-${index}-${turn.content.slice(0, 12)}`}
                        className={`max-w-[92%] break-words rounded-2xl px-4 py-3 text-sm ${
                          turn.role === 'assistant' ? 'bg-charcoal text-warm' : 'ml-auto bg-lime text-matte'
                        }`}
                      >
                        <p className="mb-1 text-[11px] uppercase tracking-[0.16em] opacity-70">
                          {turn.role === 'assistant' ? 'Interviewer' : 'You'}
                        </p>
                        {turn.content}
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 hidden lg:block">{answerForm(false)}</div>
                </section>
              </div>
              <div className="shrink-0 border-t border-line bg-matte p-3 lg:hidden">{answerForm(true)}</div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
