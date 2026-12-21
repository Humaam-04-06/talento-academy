import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError } from '@/services/api';
import { evaluateMockInterview, startMockInterview } from '@/services/quizApi';

export function StudentMockInterviewPage() {
  const { token } = useAuth();
  const [topic, setTopic] = useState('Junior web developer interview');
  const [difficulty, setDifficulty] = useState('beginner');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();

  const startMutation = useMutation({
    mutationFn: () => startMockInterview({ topic, difficulty, questionCount: 4 }, token),
    onSuccess: () => {
      setAnswers({});
      setFormError(undefined);
    },
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Interview questions could not be generated.'),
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
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Interview answers could not be evaluated.'),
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
          evaluateMutation.reset();
          startMutation.mutate();
        }}
      >
        <Input label="Role or topic" value={topic} onChange={(event) => setTopic(event.target.value)} />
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
              onChange={(event) => setAnswers((current) => ({ ...current, [question.questionId]: event.target.value }))}
            />
          ))}
          <Button loading={evaluateMutation.isPending} onClick={() => evaluateMutation.mutate()}>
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
