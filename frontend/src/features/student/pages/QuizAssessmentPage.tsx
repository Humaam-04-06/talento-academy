import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import { validateLength } from '@/utils/validation';
import { liveQueryOptions } from '@/utils/liveQuery';
import {
  fetchQuiz,
  fetchQuizzes,
  generatePracticeAssessment,
  startQuiz,
  submitPracticeAssessment,
  submitQuiz,
  warnQuiz,
  type QuizRecord,
} from '@/services/quizApi';

function formatTimer(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function attemptLabel(quiz: QuizRecord): string {
  if (quiz.attemptStatus === 'CANCELLED') return 'Cancelled';
  if (quiz.attemptStatus === 'GRADED' || quiz.attemptStatus === 'SUBMITTED') return 'Completed';
  if (quiz.attemptStatus === 'IN_PROGRESS') return 'In progress';
  return 'Not started';
}

async function enterFullscreen(node: HTMLElement | null) {
  if (!node || document.fullscreenElement) return;
  try {
    await node.requestFullscreen();
  } catch {
    // Overlay still covers the screen if the browser blocks fullscreen.
  }
}

export function StudentQuizAssessmentPage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const overlayRef = useRef<HTMLDivElement>(null);
  const [activeQuizId, setActiveQuizId] = useState<string>();
  const [started, setStarted] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [warningCount, setWarningCount] = useState(0);
  const [warningOpen, setWarningOpen] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, string>>({});
  const [practiceTopic, setPracticeTopic] = useState('Programming fundamentals');
  const [practiceDifficulty, setPracticeDifficulty] = useState('beginner');
  const [formError, setFormError] = useState<string>();
  const autoSubmitRef = useRef(false);
  const warningLockRef = useRef(false);
  const startedRef = useRef(false);

  const quizzesQuery = useQuery({
    queryKey: ['student-quizzes'],
    queryFn: () => fetchQuizzes(token),
    enabled: Boolean(token),
    ...liveQueryOptions,
  });
  const quizQuery = useQuery({
    queryKey: ['student-quiz', activeQuizId],
    queryFn: () => fetchQuiz(activeQuizId!, token),
    enabled: Boolean(activeQuizId),
  });

  const startMutation = useMutation({
    mutationFn: () => startQuiz(activeQuizId!, token),
    onSuccess: (attempt) => {
      setStarted(true);
      startedRef.current = true;
      setRemainingSeconds(attempt.remainingSeconds);
      setWarningCount(attempt.warningCount ?? 0);
      setQuestionIndex(0);
      setCancelled(false);
      setFormError(undefined);
      void queryClient.invalidateQueries({ queryKey: ['student-quizzes'] });
      void queryClient.invalidateQueries({ queryKey: ['student-quiz', activeQuizId] });
      toast.success('Quiz started', 'Stay on this screen until you submit.');
    },
    onError: (error) => {
      const message = errorMessage(error, 'Quiz could not be started.');
      setFormError(message);
      toast.error('Quiz could not be started', message);
    },
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      submitQuiz(
        activeQuizId!,
        (quizQuery.data?.questions ?? []).map((question) => ({
          questionId: question.id,
          answer: answers[question.id] ?? '',
        })),
        token
      ),
    onSuccess: async () => {
      setRemainingSeconds(null);
      setStarted(false);
      startedRef.current = false;
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
      await queryClient.invalidateQueries({ queryKey: ['student-quizzes'] });
      await queryClient.invalidateQueries({ queryKey: ['student-quiz', activeQuizId] });
      toast.success('Quiz submitted', 'Your answers were recorded.');
    },
    onError: (error) => {
      const message = errorMessage(error, 'Quiz could not be submitted.');
      setFormError(message);
      toast.error('Quiz could not be submitted', message);
    },
  });

  const practiceMutation = useMutation({
    mutationFn: () => generatePracticeAssessment({ topic: practiceTopic, difficulty: practiceDifficulty, questionCount: 5 }, token),
    onSuccess: () => toast.success('Practice quiz ready', 'Answer the questions and submit when you finish.'),
    onError: (error) => {
      const message = errorMessage(error, 'Practice quiz could not be generated.');
      setFormError(message);
      toast.error('Practice quiz could not be generated', message);
    },
  });

  const practiceSubmit = useMutation({
    mutationFn: () =>
      submitPracticeAssessment(
        {
          assessmentId: practiceMutation.data!.assessmentId,
          answers: practiceMutation.data!.questions.map((question) => ({
            questionId: question.questionId,
            selectedOptionId: practiceAnswers[question.questionId],
          })),
        },
        token
      ),
    onSuccess: () => toast.success('Practice quiz submitted', 'Your practice result is ready.'),
    onError: (error) => {
      const message = errorMessage(error, 'Practice quiz could not be submitted.');
      setFormError(message);
      toast.error('Practice quiz could not be submitted', message);
    },
  });

  const courseTitle = (quiz: QuizRecord) => (typeof quiz.course === 'object' ? quiz.course?.title : 'Course');
  const moduleTitle = (quiz: QuizRecord) => (typeof quiz.module === 'object' ? quiz.module?.title : '');
  const currentQuestion = quizQuery.data?.questions[questionIndex];
  const alreadyFinished =
    quizQuery.data?.attemptStatus === 'GRADED' ||
    quizQuery.data?.attemptStatus === 'SUBMITTED' ||
    quizQuery.data?.attemptStatus === 'CANCELLED';

  useEffect(() => {
    if (!started) return;
    void enterFullscreen(overlayRef.current);
  }, [started]);

  useEffect(() => {
    if (!started || remainingSeconds === null || submitMutation.data || submitMutation.isPending || cancelled) return;
    if (remainingSeconds <= 0) {
      if (!autoSubmitRef.current) {
        autoSubmitRef.current = true;
        submitMutation.mutate();
      }
      return;
    }
    const timer = window.setTimeout(() => setRemainingSeconds((current) => (current === null ? current : current - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [remainingSeconds, started, submitMutation, cancelled]);

  useEffect(() => {
    if (!started) return;

    const recordLeave = async () => {
      if (!startedRef.current || warningLockRef.current || submitMutation.isPending || cancelled) return;
      warningLockRef.current = true;
      try {
        const result = await warnQuiz(activeQuizId!, token);
        setWarningCount(result.warningCount);
        if (result.cancelled) {
          setCancelled(true);
          setStarted(false);
          startedRef.current = false;
          setWarningOpen(false);
          if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
          await queryClient.invalidateQueries({ queryKey: ['student-quizzes'] });
          await queryClient.invalidateQueries({ queryKey: ['student-quiz', activeQuizId] });
        } else {
          setWarningOpen(true);
        }
      } catch (error) {
        const message = errorMessage(error, 'Quiz warning could not be recorded.');
        setFormError(message);
        toast.error('Quiz warning', message);
        warningLockRef.current = false;
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') void recordLeave();
    };
    const onBlur = () => {
      void recordLeave();
    };
    const onFullscreen = () => {
      if (!document.fullscreenElement) void recordLeave();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreen);
    };
  }, [activeQuizId, cancelled, queryClient, started, submitMutation.isPending, token]);

  const openQuiz = (quizId: string) => {
    setActiveQuizId(quizId);
    setStarted(false);
    startedRef.current = false;
    setRemainingSeconds(null);
    setAnswers({});
    setQuestionIndex(0);
    setWarningCount(0);
    setWarningOpen(false);
    setCancelled(false);
    autoSubmitRef.current = false;
    warningLockRef.current = false;
    startMutation.reset();
    submitMutation.reset();
    setFormError(undefined);
  };

  const resumeFullscreen = async () => {
    setWarningOpen(false);
    warningLockRef.current = false;
    await enterFullscreen(overlayRef.current);
  };

  const overlay = started && quizQuery.data && currentQuestion
    ? createPortal(
        <div ref={overlayRef} className="fixed inset-0 z-[80] flex flex-col bg-matte text-warm">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 md:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lime">Full screen quiz</p>
              <h2 className="font-display text-2xl">{quizQuery.data.title}</h2>
            </div>
            <div className="text-right">
              {remainingSeconds !== null ? <p className="font-display text-3xl text-lime">{formatTimer(remainingSeconds)}</p> : null}
              <p className="text-sm text-muted">
                Warnings {warningCount}/3 · Question {questionIndex + 1} of {quizQuery.data.questions.length}
              </p>
            </div>
          </div>
          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 py-8">
            <p className="text-sm text-muted">Choose one answer, then continue.</p>
            <h3 className="mt-3 font-display text-3xl leading-tight">{currentQuestion.prompt}</h3>
            <div className="mt-8 grid gap-3">
              {currentQuestion.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`rounded-2xl border px-5 py-4 text-left text-base transition ${
                    answers[currentQuestion.id] === option ? 'border-lime bg-lime text-matte' : 'border-line bg-charcoal hover:border-mint/50'
                  }`}
                  onClick={() => setAnswers((current) => ({ ...current, [currentQuestion.id]: option }))}
                >
                  {option}
                </button>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                variant="outline"
                disabled={questionIndex === 0}
                onClick={() => setQuestionIndex((current) => Math.max(0, current - 1))}
              >
                Previous
              </Button>
              {questionIndex < quizQuery.data.questions.length - 1 ? (
                <Button disabled={!answers[currentQuestion.id]} onClick={() => setQuestionIndex((current) => current + 1)}>
                  Next
                </Button>
              ) : (
                <Button
                  loading={submitMutation.isPending}
                  disabled={!answers[currentQuestion.id]}
                  onClick={() => submitMutation.mutate()}
                >
                  Done
                </Button>
              )}
            </div>
          </div>
          {warningOpen ? (
            <div className="absolute inset-0 grid place-items-center bg-matte/90 p-6">
              <div className="w-full max-w-lg rounded-[28px] border border-line bg-charcoal p-6">
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-lime">Warning {warningCount} of 3</p>
                <h3 className="mt-3 font-display text-3xl">Stay on the quiz screen</h3>
                <p className="mt-3 text-muted">
                  Leaving the quiz screen is recorded. After the third warning this quiz is cancelled and cannot be attempted again.
                </p>
                <Button className="mt-6" onClick={() => void resumeFullscreen()}>
                  Return to full screen quiz
                </Button>
              </div>
            </div>
          ) : null}
        </div>,
        document.body
      )
    : null;

  const result = submitMutation.data ?? (alreadyFinished ? quizQuery.data?.lastResult : null);

  return (
    <div>
      <PageHeader
        eyebrow="Student"
        title="Quiz and Assessment"
        description="Each teacher quiz can be attempted once. Start opens a full-screen quiz, one MCQ at a time."
      />

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">Teacher quizzes</h2>
            <p className="mt-1 text-sm text-muted">This list refreshes automatically when a teacher publishes a quiz.</p>
          </div>
          <span className="rounded-full border border-lime/40 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-lime">
            Live
          </span>
        </div>
        {quizzesQuery.isLoading ? <Skeleton className="mt-4 h-32" /> : null}
        {quizzesQuery.isError ? (
          <ErrorState title="Quizzes unavailable" description="Published quizzes appear after the academy server responds." onRetry={() => void quizzesQuery.refetch()} />
        ) : null}
        {quizzesQuery.data?.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No published quizzes" description="Your teachers have not published a quiz for your courses yet." />
          </div>
        ) : null}
        <div className="mt-4 grid gap-3">
          {quizzesQuery.data?.map((quiz) => (
            <button
              key={quiz.id}
              type="button"
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                activeQuizId === quiz.id ? 'border-lime bg-charcoal' : 'border-line bg-charcoal hover:border-mint/40'
              }`}
              onClick={() => openQuiz(quiz.id)}
            >
              <p className="font-semibold">{quiz.title}</p>
              <p className="text-sm text-muted">
                {courseTitle(quiz)}
                {moduleTitle(quiz) ? ` · ${moduleTitle(quiz)}` : ''} · {quiz.questions.length} MCQs
                {quiz.timeLimitMinutes ? ` · ${quiz.timeLimitMinutes} min` : ''}
                {quiz.difficulty ? ` · ${quiz.difficulty}` : ''} · {attemptLabel(quiz)}
              </p>
            </button>
          ))}
        </div>
      </section>

      {quizQuery.data ? (
        <section className="mt-8 rounded-[28px] border border-line bg-charcoal p-5">
          <h2 className="font-display text-2xl">{quizQuery.data.title}</h2>
          <p className="mt-2 text-sm text-muted">{quizQuery.data.description || 'Read each question and choose one answer.'}</p>
          <p className="mt-3 text-sm text-muted">
            {quizQuery.data.questions.length} MCQs
            {quizQuery.data.timeLimitMinutes ? ` · ${quizQuery.data.timeLimitMinutes} minutes` : ''}
            {quizQuery.data.difficulty ? ` · ${quizQuery.data.difficulty}` : ''} · {attemptLabel(quizQuery.data)}
          </p>
          {!alreadyFinished && !cancelled && !submitMutation.data ? (
            <Button className="mt-4" loading={startMutation.isPending} onClick={() => startMutation.mutate()}>
              {quizQuery.data.attemptStatus === 'IN_PROGRESS' ? 'Resume quiz' : 'Start quiz'}
            </Button>
          ) : null}
          {cancelled || quizQuery.data.attemptStatus === 'CANCELLED' ? (
            <p className="mt-4 text-sm text-red-300">This quiz was cancelled after three screen-leave warnings. It cannot be attempted again.</p>
          ) : null}
          {result && !('questionResults' in result) ? (
            <p className="mt-4 text-sm text-mint">
              {result.cancelled ? 'Cancelled' : 'Score'} {result.score}/{result.totalPoints} ({result.percentage}%)
            </p>
          ) : null}
          {submitMutation.data ? (
            <div className="mt-4 grid gap-3">
              <p className="text-sm text-mint">
                AI score {submitMutation.data.score}/{submitMutation.data.totalPoints} ({submitMutation.data.percentage}%) ·{' '}
                {submitMutation.data.passed ? 'Passed' : 'Keep practicing'}. This result is now on your teacher dashboard.
              </p>
              {submitMutation.data.questionResults.map((item, index) => (
                <p key={item.questionId} className="text-sm text-muted">
                  {index + 1}. {item.isCorrect ? 'Correct' : 'Incorrect'} · Your answer: {item.selectedAnswer || 'No answer'} · Correct:{' '}
                  {item.correctAnswer}
                </p>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {overlay}

      <section className="mt-8 rounded-[28px] border border-line bg-charcoal p-5">
        <h2 className="font-display text-2xl">Practice assessment</h2>
        <p className="mt-2 text-sm text-muted">Optional practice stays on the student dashboard and is separate from teacher quizzes.</p>
        <form
          className="mt-4 grid gap-4 md:grid-cols-[1fr_180px_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            const topicError = validateLength(
              practiceTopic,
              3,
              120,
              'Enter a topic of at least 3 characters.',
              'Topic cannot exceed 120 characters.'
            );
            if (topicError) {
              setFormError(topicError);
              return;
            }
            setPracticeAnswers({});
            setFormError(undefined);
            practiceSubmit.reset();
            practiceMutation.mutate();
          }}
        >
          <Input
            label="Topic"
            value={practiceTopic}
            error={formError && formError.includes('topic') ? formError : undefined}
            onChange={(event) => setPracticeTopic(event.target.value)}
          />
          <Select
            label="Difficulty"
            value={practiceDifficulty}
            onChange={(event) => setPracticeDifficulty(event.target.value)}
            options={[
              { label: 'Beginner', value: 'beginner' },
              { label: 'Intermediate', value: 'intermediate' },
              { label: 'Advanced', value: 'advanced' },
            ]}
          />
          <div className="flex items-end">
            <Button type="submit" loading={practiceMutation.isPending}>
              Generate quiz
            </Button>
          </div>
        </form>
        {practiceMutation.data ? (
          <div className="mt-6 grid gap-4">
            {practiceMutation.data.questions.map((question, index) => (
              <fieldset key={question.questionId} className="rounded-2xl border border-line p-4">
                <legend className="px-1 font-semibold">
                  {index + 1}. {question.prompt}
                </legend>
                <div className="mt-3 grid gap-2">
                  {question.options.map((option) => (
                    <label key={option.optionId} className="flex items-center gap-3 rounded-2xl border border-line px-4 py-3 text-sm">
                      <input
                        type="radio"
                        name={question.questionId}
                        checked={practiceAnswers[question.questionId] === option.optionId}
                        onChange={() => setPracticeAnswers((current) => ({ ...current, [question.questionId]: option.optionId }))}
                      />
                      {option.text}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <Button
              loading={practiceSubmit.isPending}
              onClick={() => {
                const unanswered = practiceMutation.data?.questions.find((question) => !practiceAnswers[question.questionId]);
                if (unanswered) {
                  setFormError('Answer every practice question before submitting.');
                  return;
                }
                setFormError(undefined);
                practiceSubmit.mutate();
              }}
            >
              Submit practice quiz
            </Button>
            {practiceSubmit.data ? (
              <p className="text-sm text-mint">
                Score {practiceSubmit.data.score}/{practiceSubmit.data.maximumScore} ({Math.round(practiceSubmit.data.scorePercent)}%)
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <div className="mt-4">
        <FormError message={formError} />
      </div>
    </div>
  );
}
