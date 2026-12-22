import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/TableSkeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { ApiError } from '@/services/api';
import { errorMessage } from '@/utils/errors';
import { fetchAssignments, fetchSubmissions, gradeSubmission, recordId, type SubmissionRecord } from '@/services/assignmentApi';
import { formatDateTime } from '@/utils/datetime';
import { compactErrors, hasErrors, validateLength, validateScore } from '@/utils/validation';

export function TeacherSubmissionsPage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const assignmentId = params.get('assignmentId') ?? '';
  const [selected, setSelected] = useState<SubmissionRecord | null>(null);
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const assignmentsQuery = useQuery({ queryKey: ['teacher-assignments'], queryFn: () => fetchAssignments(token) });
  const submissionsQuery = useQuery({
    queryKey: ['teacher-submissions', assignmentId],
    queryFn: () => fetchSubmissions(assignmentId, token),
    enabled: Boolean(assignmentId),
  });
  const assignment = (assignmentsQuery.data ?? []).find((item) => recordId(item) === assignmentId);

  const gradeMutation = useMutation({
    mutationFn: () => {
      const numericScore = Number(score);
      if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100) {
        throw new ApiError('Enter a score between 0 and 100.', 400, 'VALIDATION_ERROR');
      }
      return gradeSubmission(recordId(selected ?? {}), { score: numericScore, feedback }, token);
    },
    onSuccess: async () => {
      setFormError(undefined);
      toast.success('Grade saved', 'The student submission was graded.');
      await queryClient.invalidateQueries({ queryKey: ['teacher-submissions', assignmentId] });
      setSelected(null);
    },
    onError: (error) => {
      const message = errorMessage(error, 'Grade could not be saved.');
      setFormError(message);
      toast.error('Grade could not be saved', message);
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Teacher"
        title="Submissions"
        description="Student submissions appear in a table. View details to read the work and grade it from this section."
      />
      <div className="mb-6 max-w-md">
        <Select
          label="Assignment"
          value={assignmentId}
          onChange={(event) => setParams(event.target.value ? { assignmentId: event.target.value } : {})}
          options={[
            { label: 'Select an assignment', value: '' },
            ...(assignmentsQuery.data ?? []).map((item) => ({ label: item.title, value: recordId(item) })),
          ]}
        />
      </div>
      {!assignmentId ? (
        <p className="text-sm text-muted">Choose an assignment to load student submissions.</p>
      ) : (
        <>
          {submissionsQuery.isLoading ? <TableSkeleton /> : null}
          {submissionsQuery.isError ? (
            <ErrorState
              title="Submissions could not be loaded"
              description="The submissions API did not return records."
              onRetry={() => {
                void submissionsQuery.refetch();
              }}
            />
          ) : null}
          {submissionsQuery.data ? (
            <DataTable
              rows={submissionsQuery.data}
              rowKey={(row) => recordId(row)}
              emptyTitle="No submissions yet"
              emptyDescription="Student submissions will appear here."
              columns={[
                {
                  key: 'student',
                  header: 'Student',
                  render: (row) => (typeof row.student === 'object' ? row.student?.name ?? 'Student' : 'Student'),
                },
                {
                  key: 'email',
                  header: 'Email',
                  render: (row) => (typeof row.student === 'object' ? row.student?.email ?? '—' : '—'),
                },
                { key: 'status', header: 'Status', render: (row) => row.status },
                { key: 'score', header: 'Score', render: (row) => (typeof row.score === 'number' ? String(row.score) : '—') },
                { key: 'submitted', header: 'Submitted', render: (row) => formatDateTime(row.createdAt) },
                {
                  key: 'actions',
                  header: 'Details',
                  render: (row) => (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelected(row);
                        setScore(typeof row.score === 'number' ? String(row.score) : '');
                        setFeedback(row.feedback ?? '');
                        setFormError(undefined);
                      }}
                    >
                      View details
                    </Button>
                  ),
                },
              ]}
            />
          ) : null}
        </>
      )}
      <Modal open={Boolean(selected)} title="Assignment submission" onClose={() => setSelected(null)} wide>
        {selected ? (
          <div className="grid gap-4">
            <div className="rounded-2xl border border-line p-4 text-sm text-muted">
              <p className="font-semibold text-warm">{assignment?.title ?? 'Assignment'}</p>
              <p className="mt-2">{assignment?.instructions}</p>
              <p className="mt-3 text-warm">
                {typeof selected.student === 'object' ? selected.student?.name : 'Student'} · {selected.status}
              </p>
              <p className="mt-3 whitespace-pre-wrap text-warm">{selected.content}</p>
            </div>
            <form
              className="grid gap-4"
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
              <Button type="submit" loading={gradeMutation.isPending}>
                Save grade
              </Button>
            </form>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
