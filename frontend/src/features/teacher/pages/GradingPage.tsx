import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import { compactErrors, hasErrors, validateLength, validateScore } from '@/utils/validation';
import { fetchAssignments, fetchSubmissions, gradeSubmission, recordId } from '@/services/assignmentApi';

export function TeacherGradingPage() {
  const { token } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const submissionId = params.get('submissionId') ?? '';
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const assignmentsQuery = useQuery({ queryKey: ['teacher-assignments'], queryFn: () => fetchAssignments(token) });
  const firstAssignmentId = assignmentsQuery.data?.[0] ? recordId(assignmentsQuery.data[0]) : '';
  const submissionsQuery = useQuery({
    queryKey: ['grade-submissions', firstAssignmentId],
    queryFn: () => fetchSubmissions(firstAssignmentId, token),
    enabled: Boolean(firstAssignmentId),
  });
  const submission = submissionsQuery.data?.find((item) => recordId(item) === submissionId);

  const gradeMutation = useMutation({
    mutationFn: () => gradeSubmission(submissionId, { score: Number(score), feedback }, token),
    onSuccess: () => {
      setSaved(true);
      setFormError(undefined);
      toast.success('Grade saved', 'The submission grade was recorded.');
    },
    onError: (error) => {
      const message = errorMessage(error, 'Grade could not be saved.');
      setFormError(message);
      toast.error('Grade could not be saved', message);
    },
  });

  if (!submissionId) {
    return <EmptyState title="Select a submission" description="Open a submission from the submissions page to grade it." />;
  }

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Teacher</p>
      <h1 className="mt-3 font-display text-4xl">Grading</h1>
      <p className="mt-3 text-muted">{submission?.content ?? 'Load the submission from the assignment submissions list.'}</p>
      <form
        className="mt-8 grid max-w-xl gap-4 rounded-[28px] border border-line bg-charcoal p-5"
        onSubmit={(event) => {
          event.preventDefault();
          const errors = compactErrors({
            score: validateScore(score),
            feedback: validateLength(feedback, 5, 2000, 'Enter feedback of at least 5 characters.', 'Feedback cannot exceed 2000 characters.'),
          });
          setFieldErrors(errors as Record<string, string>);
          if (hasErrors(errors)) return;
          gradeMutation.mutate();
        }}
      >
        <Input label="Score (0-100)" value={score} error={fieldErrors.score} onChange={(event) => setScore(event.target.value)} />
        <Textarea label="Feedback" value={feedback} error={fieldErrors.feedback} onChange={(event) => setFeedback(event.target.value)} />
        <FormError message={formError} />
        {saved ? <p className="text-sm text-mint">Grade saved from the academy server.</p> : null}
        <Button type="submit" loading={gradeMutation.isPending}>
          Save grade
        </Button>
      </form>
    </div>
  );
}
