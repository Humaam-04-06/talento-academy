import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { DateTimeField } from '@/components/ui/DateField';
import { TableSkeleton } from '@/components/ui/TableSkeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import { createAssignment, fetchAssignments, recordId } from '@/services/assignmentApi';
import { fetchMyTeacherBatches, fetchMyTeacherCourses } from '@/services/teacherApi';
import { formatDateTime } from '@/utils/datetime';
import { compactErrors, hasErrors, validateLength, validateRequired } from '@/utils/validation';

export function TeacherAssignmentsPage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [courseId, setCourseId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const assignmentsQuery = useQuery({ queryKey: ['teacher-assignments'], queryFn: () => fetchAssignments(token) });
  const coursesQuery = useQuery({ queryKey: ['teacher-courses'], queryFn: () => fetchMyTeacherCourses(token) });
  const batchesQuery = useQuery({ queryKey: ['teacher-batches'], queryFn: () => fetchMyTeacherBatches(token) });

  const batchesForCourse = useMemo(
    () =>
      (batchesQuery.data ?? []).filter((batch) => {
        if (!courseId) return false;
        if (typeof batch.course === 'object') {
          return String((batch.course as { _id?: string })._id ?? '') === courseId || batch.course?.title ===
            coursesQuery.data?.find((course) => (course.id ?? course._id) === courseId)?.title;
        }
        return String(batch.course) === courseId;
      }),
    [batchesQuery.data, courseId, coursesQuery.data]
  );

  const createMutation = useMutation({
    mutationFn: () => createAssignment({ courseId, batchId, title, instructions, dueAt: dueAt || undefined }, token),
    onSuccess: async () => {
      setTitle('');
      setInstructions('');
      setDueAt('');
      setFormError(undefined);
      setOpen(false);
      toast.success('Assignment published', 'Students in the selected batch can now see this assignment.');
      await queryClient.invalidateQueries({ queryKey: ['teacher-assignments'] });
    },
    onError: (error) => {
      const message = errorMessage(error, 'Assignment could not be created.');
      setFormError(message);
      toast.error('Assignment could not be created', message);
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Teacher"
        title="Assignments"
        description="Select both a course and a batch, because the same course can run in more than one batch."
        action={<Button onClick={() => setOpen(true)}>Create assignment</Button>}
      />
      {assignmentsQuery.isLoading ? <TableSkeleton /> : null}
      {assignmentsQuery.isError ? (
        <ErrorState
          title="Assignments could not be loaded"
          description="The assignment API did not return records."
          onRetry={() => {
            void assignmentsQuery.refetch();
          }}
        />
      ) : null}
      {assignmentsQuery.data ? (
        <DataTable
          rows={assignmentsQuery.data}
          rowKey={(row) => recordId(row) || row.title}
          emptyTitle="No assignments yet"
          emptyDescription="Create an assignment for an assigned course and batch."
          columns={[
            { key: 'title', header: 'Assignment', render: (row) => <span className="font-semibold">{row.title}</span> },
            {
              key: 'course',
              header: 'Course',
              render: (row) => (typeof row.course === 'object' ? row.course?.title ?? '—' : '—'),
            },
            {
              key: 'batch',
              header: 'Batch',
              render: (row) => (typeof row.batch === 'object' ? row.batch?.name ?? '—' : '—'),
            },
            { key: 'due', header: 'Due', render: (row) => formatDateTime(row.dueAt) },
            { key: 'status', header: 'Status', render: (row) => row.status },
            {
              key: 'actions',
              header: 'Submissions',
              render: (row) => (
                <Link to={`/teacher/submissions?assignmentId=${recordId(row)}`} className="text-sm text-lime">
                  View submissions
                </Link>
              ),
            },
          ]}
        />
      ) : null}

      <Modal
        open={open}
        title="Create assignment"
        description="Choose a course and batch, then publish the assignment to those students."
        onClose={() => setOpen(false)}
      >
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const errors = compactErrors({
              courseId: validateRequired(courseId, 'Select a course.'),
              batchId: validateRequired(batchId, 'Select a batch.'),
              title: validateLength(title, 3, 120, 'Enter an assignment title of at least 3 characters.', 'Title cannot exceed 120 characters.'),
              instructions: validateLength(instructions, 10, 4000, 'Enter instructions of at least 10 characters.', 'Instructions cannot exceed 4000 characters.'),
              dueAt: dueAt ? undefined : 'Select a due date and time.',
            });
            setFieldErrors(errors as Record<string, string>);
            if (hasErrors(errors)) return;
            createMutation.mutate();
          }}
        >
          <Select
            label="Course"
            error={fieldErrors.courseId}
            value={courseId}
            onChange={(event) => {
              setCourseId(event.target.value);
              setBatchId('');
            }}
            options={[
              { label: 'Select a course', value: '' },
              ...(coursesQuery.data ?? []).map((course) => ({
                label: course.title,
                value: course.id ?? course._id ?? '',
              })),
            ]}
          />
          <Select
            label="Batch"
            error={fieldErrors.batchId}
            value={batchId}
            onChange={(event) => setBatchId(event.target.value)}
            options={[
              { label: 'Select a batch', value: '' },
              ...batchesForCourse.map((batch) => ({
                label: batch.name,
                value: batch._id ?? '',
              })),
            ]}
          />
          <Input label="Title" value={title} error={fieldErrors.title} onChange={(event) => setTitle(event.target.value)} />
          <Textarea label="Instructions" value={instructions} error={fieldErrors.instructions} onChange={(event) => setInstructions(event.target.value)} />
          <DateTimeField label="Due date" value={dueAt} error={fieldErrors.dueAt} onChange={setDueAt} />
          <FormError message={formError} />
          <Button type="submit" loading={createMutation.isPending}>
            Publish assignment
          </Button>
        </form>
      </Modal>
    </div>
  );
}
