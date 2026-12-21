import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError } from '@/services/api';
import {
  fetchQuiz,
  fetchQuizzes,
  generatePracticeAssessment,
  submitPracticeAssessment,
  submitQuiz,
  type QuizRecord,
} from '@/services/quizApi';

export function StudentQuizAssessmentPage() {
  const { token } = useAuth();
  const [activeQuizId, setActiveQuizId] = useState<string>();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [practiceTopic, setPracticeTopic] = useState('Programming fundamentals');
  const [practiceDifficulty, setPracticeDifficulty] = useState('beginner');
  const [formError, setFormError] = useState<string>();

  const quizzesQuery = useQuery({ queryKey: ['student-quizzes'], queryFn: () => fetchQuizzes(token) });
  const quizQuery = useQuery({
    queryKey: ['student-quiz', activeQuizId],
    queryFn: () => fetchQuiz(activeQuizId!, token),
    enabled: Boolean(activeQuizId),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      submitQuiz(
        activeQuizId!,
        Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer })),
        token
      ),
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Quiz could not be submitted.'),
  });

  const practiceMutation = useMutation({
    mutationFn: () => generatePracticeAssessment({ topic: practiceTopic, difficulty: practiceDifficulty, questionCount: 5 }, token),
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Practice quiz could not be generated.'),
  });

  const practiceSubmit = useMutation({
    mutationFn: () =>
      submitPracticeAssessment(
        {
          assessmentId: practiceMutation.data!.assessmentId,
          answers: practiceMutation.data!.questions.map((question) => ({
            questionId: question.questionId,
            selectedOptionId: answers[question.questionId],
          })),
        },
        token
      ),
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Practice quiz could not be submitted.'),
  });

  const courseTitle = (quiz: QuizRecord) => (typeof quiz.course === 'object' ? quiz.course?.title : 'Course');

  return (
    <div>
      <PageHeader
        eyebrow="Student"
        title="Quiz and Assessment"
        description="Take quizzes published by your teachers, or start a short practice assessment."
      />

      <section className="rounded-[28px] border border-line bg-charcoal p-5">
        <h2 className="font-display text-2xl">Practice assessment</h2>
        <form
          className="mt-4 grid gap-4 md:grid-cols-[1fr_180px_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            setAnswers({});
            setFormError(undefined);
            practiceSubmit.reset();
            practiceMutation.mutate();
          }}
        >
          <Input label="Topic" value={practiceTopic} onChange={(event) => setPracticeTopic(event.target.value)} />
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
                        checked={answers[question.questionId] === option.optionId}
                        onChange={() => setAnswers((current) => ({ ...current, [question.questionId]: option.optionId }))}
                      />
                      {option.text}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <Button loading={practiceSubmit.isPending} onClick={() => practiceSubmit.mutate()}>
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

      <section className="mt-8">
        <h2 className="font-display text-2xl">Teacher quizzes</h2>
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
              className="rounded-2xl border border-line bg-charcoal px-4 py-3 text-left"
              onClick={() => {
                setActiveQuizId(quiz.id);
                setAnswers({});
                submitMutation.reset();
                setFormError(undefined);
              }}
            >
              <p className="font-semibold">{quiz.title}</p>
              <p className="text-sm text-muted">
                {courseTitle(quiz)} · {quiz.questions.length} questions
              </p>
            </button>
          ))}
        </div>
      </section>

      {quizQuery.data ? (
        <section className="mt-8 rounded-[28px] border border-line bg-charcoal p-5">
          <h2 className="font-display text-2xl">{quizQuery.data.title}</h2>
          <div className="mt-4 grid gap-4">
            {quizQuery.data.questions.map((question, index) => (
              <fieldset key={question.id} className="rounded-2xl border border-line p-4">
                <legend className="px-1 font-semibold">
                  {index + 1}. {question.prompt}
                </legend>
                <div className="mt-3 grid gap-2">
                  {question.options.map((option) => (
                    <label key={option} className="flex items-center gap-3 rounded-2xl border border-line px-4 py-3 text-sm">
                      <input
                        type="radio"
                        name={question.id}
                        checked={answers[question.id] === option}
                        onChange={() => setAnswers((current) => ({ ...current, [question.id]: option }))}
                      />
                      {option}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <Button className="mt-5" loading={submitMutation.isPending} onClick={() => submitMutation.mutate()}>
            Submit quiz
          </Button>
          {submitMutation.data ? (
            <p className="mt-4 text-sm text-mint">
              Score {submitMutation.data.score}/{submitMutation.data.totalPoints} ({submitMutation.data.percentage}%) ·{' '}
              {submitMutation.data.passed ? 'Passed' : 'Keep practicing'}
            </p>
          ) : null}
        </section>
      ) : null}

      <div className="mt-4">
        <FormError message={formError} />
      </div>
    </div>
  );
}
