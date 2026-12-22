import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import { evaluateMockInterview, startMockInterview } from '@/services/quizApi';
import { compactErrors, hasErrors, validateLength } from '@/utils/validation';

export function StudentMockInterviewPage() {
  const { token } = useAuth();
  const toast = useToast();
  const [topic, setTopic] = useState('Junior web developer interview');
  const [difficulty, setDifficulty] = useState('beginner');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [answerErrors, setAnswerErrors] = useState<Record<string, string>>({});

  const startMutation = useMutation({
    mutationFn: () => startMockInterview({ topic, difficulty, questionCount: 4 }, token),
    onSuccess: () => {
      setAnswers({});
      setFormError(undefined);
      toast.success('Interview started', 'Answer each question, then submit for evaluation.');
    },
    onError: (error) => {
      const message = errorMessage(error, 'Interview questions could not be generated.');
      setFormError(message);
      toast.error('Interview could not be started', message);
    },
  });

  const evaluateMutation = useMutation({
    mutationFn: () =>
      evaluateMockInterview(
        {
          interviewId: startMutation.data!.interviewId,
          answers: startMutation.data!.questions.map((question) => ({
            questionId: question.questionId,
            answer: answers[question.questionId] ?? '',
          })),
        },
        token
      ),
    onSuccess: () => {
      toast.success('Interview evaluated', 'Review the feedback for each answer.');
    },
    onError: (error) => {
      const message = errorMessage(error, 'Interview answers could not be evaluated.');
      setFormError(message);
      toast.error('Interview could not be evaluated', message);
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Student"
        title="Mock Interview"
        description="Practice interview questions and review structured feedback after you submit your answers."
      />
      <form
        className="grid gap-4 rounded-[28px] border border-line bg-charcoal p-5 md:grid-cols-[1fr_180px_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          const errors = compactErrors({
            topic: validateLength(topic, 3, 120, 'Enter a role or topic of at least 3 characters.', 'Topic cannot exceed 120 characters.'),
          });
          setFieldErrors(errors as Record<string, string>);
          if (hasErrors(errors)) return;
          evaluateMutation.reset();
          startMutation.mutate();
        }}
      >
        <Input label="Role or topic" value={topic} error={fieldErrors.topic} onChange={(event) => setTopic(event.target.value)} />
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
        <div className="flex items-end">
          <Button type="submit" loading={startMutation.isPending}>
            Start interview
          </Button>
        </div>
      </form>

      {startMutation.data ? (
        <div className="mt-6 grid gap-4">
          {startMutation.data.questions.map((question, index) => (
            <Textarea
              key={question.questionId}
              label={`Question ${index + 1}: ${question.prompt}`}
              value={answers[question.questionId] ?? ''}
              error={answerErrors[question.questionId]}
              onChange={(event) => {
                setAnswers((current) => ({ ...current, [question.questionId]: event.target.value }));
                setAnswerErrors((current) => ({ ...current, [question.questionId]: '' }));
              }}
            />
          ))}
          <Button
            loading={evaluateMutation.isPending}
            onClick={() => {
              const nextErrors: Record<string, string> = {};
              for (const question of startMutation.data?.questions ?? []) {
                const error = validateLength(
                  answers[question.questionId] ?? '',
                  10,
                  2000,
                  'Enter an answer of at least 10 characters.',
                  'Answer cannot exceed 2000 characters.'
                );
                if (error) nextErrors[question.questionId] = error;
              }
              setAnswerErrors(nextErrors);
              if (Object.keys(nextErrors).length > 0) {
                setFormError('Complete every interview answer before submitting.');
                return;
              }
              setFormError(undefined);
              evaluateMutation.mutate();
            }}
          >
            Submit answers
          </Button>
        </div>
      ) : null}

      {evaluateMutation.data ? (
        <section className="mt-6 rounded-[28px] border border-line bg-olive p-5">
          <h2 className="font-display text-2xl">Feedback</h2>
          <p className="mt-3 text-sm text-warm">{evaluateMutation.data.overallEvaluation}</p>
          <p className="mt-3 text-sm text-mint">
            Score {evaluateMutation.data.totalScore}/{evaluateMutation.data.maximumScore}
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div>
              <p className="font-semibold">Strengths</p>
              <ul className="mt-2 list-disc pl-5 text-sm text-muted">
                {evaluateMutation.data.feedback.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold">Weaknesses</p>
              <ul className="mt-2 list-disc pl-5 text-sm text-muted">
                {evaluateMutation.data.feedback.weaknesses.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold">Next practice</p>
              <ul className="mt-2 list-disc pl-5 text-sm text-muted">
                {evaluateMutation.data.feedback.improvementSuggestions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      <div className="mt-4">
        <FormError message={formError} />
      </div>
    </div>
  );
}
