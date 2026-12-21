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
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError } from '@/services/api';
import { createAssignment, fetchAssignments, recordId } from '@/services/assignmentApi';
import { fetchMyTeacherBatches, fetchMyTeacherCourses } from '@/services/teacherApi';
import { formatDateTime } from '@/utils/datetime';

export function TeacherAssignmentsPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [courseId, setCourseId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [formError, setFormError] = useState<string>();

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
      await queryClient.invalidateQueries({ queryKey: ['teacher-assignments'] });
    },
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Assignment could not be created.'),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Teacher"
        title="Assignments"
        description="Select both a course and a batch, because the same course can run in more than one batch."
        action={<Button onClick={() => setOpen(true)}>Create assignment</Button>}
      />
      {assignmentsQuery.isLoading ? <Skeleton className="h-40" /> : null}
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

      <Modal open={open} title="Create assignment" onClose={() => setOpen(false)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createMutation.mutate();
          }}
        >
          <Select
            label="Course"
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
          <Input label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <Textarea label="Instructions" value={instructions} onChange={(event) => setInstructions(event.target.value)} />
          <Input label="Due date and time" type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} />
          <FormError message={formError} />
          <Button type="submit" loading={createMutation.isPending}>
            Publish assignment
          </Button>
        </form>
      </Modal>
    </div>
  );
}
