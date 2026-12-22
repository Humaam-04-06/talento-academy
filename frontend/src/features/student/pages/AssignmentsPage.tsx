import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { fetchAssignments, recordId, submitAssignment, type AssignmentRecord } from '@/services/assignmentApi';
import { errorMessage } from '@/utils/errors';
import { formatDateTime } from '@/utils/datetime';
import { liveQueryOptions } from '@/utils/liveQuery';
import { validateLength } from '@/utils/validation';

function courseTitle(assignment: AssignmentRecord): string {
  return typeof assignment.course === 'object' ? assignment.course?.title ?? 'Course' : 'Course';
}

function batchName(assignment: AssignmentRecord): string {
  return typeof assignment.batch === 'object' ? assignment.batch?.name ?? 'Batch' : 'Assigned batch';
}

export function StudentAssignmentsPage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [courseFilter, setCourseFilter] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [content, setContent] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const [formError, setFormError] = useState<string>();

  const assignmentsQuery = useQuery({
    queryKey: ['student-assignments'],
    queryFn: () => fetchAssignments(token),
    enabled: Boolean(token),
    ...liveQueryOptions,
  });

  const assignments = assignmentsQuery.data ?? [];
  const courses = useMemo(
    () =>
      Array.from(
        new Map(
          assignments.map((assignment) => {
            const id =
              typeof assignment.course === 'object'
                ? assignment.course?._id ?? courseTitle(assignment)
                : String(assignment.course ?? courseTitle(assignment));
            return [id, courseTitle(assignment)] as const;
          })
        ).entries()
      ),
    [assignments]
  );

  const filtered = assignments.filter((assignment) => {
    if (!courseFilter) return true;
    const id =
      typeof assignment.course === 'object'
        ? assignment.course?._id ?? courseTitle(assignment)
        : String(assignment.course ?? '');
    return id === courseFilter || courseTitle(assignment) === courseFilter;
  });

  const selected = filtered.find((assignment) => recordId(assignment) === selectedId) ?? filtered[0];
  const selectedKey = selected ? recordId(selected) : '';

  useEffect(() => {
    if (!selected) {
      setContent('');
      return;
    }
    setContent(selected.submission?.content ?? '');
    setFieldError(undefined);
    setFormError(undefined);
  }, [selectedKey]);

  const submitMutation = useMutation({
    mutationFn: () => submitAssignment(recordId(selected!), { content }, token),
    onSuccess: async () => {
      setFormError(undefined);
      toast.success('Assignment submitted', 'Your teacher can now review this submission.');
      await queryClient.invalidateQueries({ queryKey: ['student-assignments'] });
    },
    onError: (error) => {
      const message = errorMessage(error, 'Assignment could not be submitted.');
      setFormError(message);
      toast.error('Submission failed', message);
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Student"
        title="Assignments"
        description="Assignments published for your batch appear here. Open one, write your answer, and submit it to your teacher."
      />

      {assignmentsQuery.isLoading ? <Skeleton className="h-56" /> : null}
      {assignmentsQuery.isError ? (
        <ErrorState
          title="Assignments unavailable"
          description="Assignments appear after the academy server responds."
          onRetry={() => {
            void assignmentsQuery.refetch();
          }}
        />
      ) : null}

      {!assignmentsQuery.isLoading && !assignmentsQuery.isError && assignments.length === 0 ? (
        <EmptyState
          title="No assignments yet"
          description="When your teacher publishes an assignment for your batch, it will appear here for submission."
        />
      ) : null}

      {assignments.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="grid gap-4">
            <Select
              label="Course"
              value={courseFilter}
              onChange={(event) => {
                setCourseFilter(event.target.value);
                setSelectedId('');
              }}
              options={[{ label: 'All courses', value: '' }, ...courses.map(([id, title]) => ({ label: title, value: id }))]}
            />
            <div className="grid gap-3">
              {filtered.map((assignment) => {
                const id = recordId(assignment);
                const active = selected && recordId(selected) === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedId(id)}
                    className={`rounded-[24px] border p-4 text-left transition ${
                      active ? 'border-lime bg-olive' : 'border-line bg-charcoal hover:border-mint/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold">{assignment.title}</p>
                      <Badge tone={assignment.submission ? 'mint' : 'neutral'}>
                        {assignment.submission?.status ?? 'Pending'}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm text-muted">
                      {courseTitle(assignment)} · {batchName(assignment)}
                    </p>
                    <p className="mt-1 text-sm text-muted">Due {formatDateTime(assignment.dueAt)}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {selected ? (
            <section className="rounded-[28px] border border-line bg-charcoal p-6">
              <p className="text-sm text-mint">
                {courseTitle(selected)} · {batchName(selected)}
              </p>
              <h2 className="mt-2 font-display text-3xl">{selected.title}</h2>
              <p className="mt-3 text-sm text-muted">Due {formatDateTime(selected.dueAt)}</p>
              <p className="mt-4 whitespace-pre-wrap text-warm">{selected.instructions}</p>

              {selected.submission?.status === 'GRADED' ? (
                <div className="mt-5 rounded-2xl border border-line bg-olive/40 p-4">
                  <p className="font-semibold text-lime">Score {selected.submission.score ?? '—'}/100</p>
                  <p className="mt-2 text-sm text-muted">{selected.submission.feedback || 'No feedback added yet.'}</p>
                </div>
              ) : null}

              <form
                className="mt-6 grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  const error = validateLength(
                    content,
                    10,
                    8000,
                    'Write a submission of at least 10 characters.',
                    'Submission cannot exceed 8000 characters.'
                  );
                  if (error) {
                    setFieldError(error);
                    return;
                  }
                  setFieldError(undefined);
                  submitMutation.mutate();
                }}
              >
                <Textarea
                  label={selected.submission ? 'Update submission' : 'Your submission'}
                  value={content}
                  error={fieldError}
                  onChange={(event) => setContent(event.target.value)}
                />
                <FormError message={formError} />
                <Button type="submit" loading={submitMutation.isPending}>
                  {selected.submission ? 'Update submission' : 'Submit assignment'}
                </Button>
              </form>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
