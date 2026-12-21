import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError } from '@/services/api';
import { createBatch, fetchBatches, updateBatch, type BatchRecord } from '@/services/batchApi';
import { fetchAdminCourses } from '@/services/courseApi';
import { CLASS_DAYS, formatClassDays } from '@/data/classDays';
import { formatDate, recordId, toDateInput } from '@/utils/datetime';
import { batchStatusLabel } from '@/utils/statusLabels';
import { cn } from '@/utils/cn';

const emptyForm = {
  courseId: '',
  name: '',
  startDate: '',
  endDate: '',
  timeSlot: '',
  days: [] as string[],
  status: 'UNDER_REGISTRATION',
};

export function AdminBatchesPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<BatchRecord | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string>();

  const batchesQuery = useQuery({ queryKey: ['admin-batches'], queryFn: () => fetchBatches(token) });
  const coursesQuery = useQuery({ queryKey: ['admin-courses'], queryFn: () => fetchAdminCourses(token) });

  const selectableCourses = useMemo(() => {
    const courses = coursesQuery.data ?? [];
    if (editing) return courses;
    return courses.filter((course) => course.status === 'DRAFT' || !course.status || course.status === 'PUBLISHED' || course.status === 'CLOSED');
  }, [coursesQuery.data, editing]);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-batches'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
  };

  const createMutation = useMutation({
    mutationFn: () =>
      createBatch(
        {
          courseId: form.courseId,
          name: form.name,
          startDate: form.startDate,
          endDate: form.endDate,
          timeSlot: form.timeSlot,
          days: form.days,
        },
        token
      ),
    onSuccess: async () => {
      setForm(emptyForm);
      setFormError(undefined);
      setCreateOpen(false);
      await refresh();
    },
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Batch could not be created.'),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      updateBatch(
        recordId(editing ?? {}),
        {
          courseId: form.courseId,
          name: form.name,
          startDate: form.startDate,
          endDate: form.endDate,
          timeSlot: form.timeSlot,
          days: form.days,
          status: form.status,
        },
        token
      ),
    onSuccess: async () => {
      setEditing(null);
      setFormError(undefined);
      await refresh();
    },
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Batch could not be updated.'),
  });

  const openEdit = (batch: BatchRecord) => {
    setEditing(batch);
    setForm({
      courseId: typeof batch.course === 'object' ? batch.course?._id ?? '' : String(batch.course ?? ''),
      name: batch.name,
      startDate: toDateInput(batch.schedule?.startDate),
      endDate: toDateInput(batch.schedule?.endDate),
      timeSlot: batch.schedule?.timeSlot ?? '',
      days: batch.schedule?.days ?? [],
      status: batch.status,
    });
    setFormError(undefined);
  };

  const fields = (
    <>
      <Select
        label="Course"
        value={form.courseId}
        onChange={(event) => setForm((current) => ({ ...current, courseId: event.target.value }))}
        options={[
          { label: 'Select a course', value: '' },
          ...selectableCourses.map((course) => ({
            label: `${course.title} (${course.status ?? 'DRAFT'})`,
            value: course.id,
          })),
        ]}
      />
      <Input label="Batch name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
      <Input
        label="Start date"
        type="date"
        value={form.startDate}
        onChange={(event) => setForm((current) => ({ ...current, startDate: event.target.value }))}
      />
      <Input
        label="End date"
        type="date"
        value={form.endDate}
        onChange={(event) => setForm((current) => ({ ...current, endDate: event.target.value }))}
      />
      <Input
        label="Class time"
        value={form.timeSlot}
        onChange={(event) => setForm((current) => ({ ...current, timeSlot: event.target.value }))}
        placeholder="6:00 PM - 8:00 PM"
      />
      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium text-warm">Class days</legend>
        <div className="flex flex-wrap gap-2">
          {CLASS_DAYS.map((day) => {
            const selected = form.days.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={selected}
                className={cn(
                  'rounded-full border px-3 py-2 text-sm transition',
                  selected ? 'border-lime bg-lime text-matte' : 'border-line bg-olive text-muted hover:border-mint/40 hover:text-warm'
                )}
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    days: selected
                      ? current.days.filter((item) => item !== day)
                      : CLASS_DAYS.filter((item) => item === day || current.days.includes(item)),
                  }))
                }
              >
                {day}
              </button>
            );
          })}
        </div>
      </fieldset>
      {editing ? (
        <Select
          label="Status"
          value={form.status}
          onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
          options={[
            { label: 'Under registration', value: 'UNDER_REGISTRATION' },
            { label: 'Started', value: 'STARTED' },
            { label: 'Ended', value: 'ENDED' },
            { label: 'Cancelled', value: 'CANCELLED' },
          ]}
        />
      ) : null}
    </>
  );

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Batches"
        description="Link a draft course to a batch with start and end dates. The course then becomes active and admission closes one day before the start date."
        action={<Button onClick={() => { setForm(emptyForm); setCreateOpen(true); setFormError(undefined); }}>Add Batch</Button>}
      />
      {batchesQuery.isLoading ? <Skeleton className="h-40" /> : null}
      {batchesQuery.isError ? (
        <ErrorState
          title="Batches could not be loaded"
          description="The batch API did not return records."
          onRetry={() => {
            void batchesQuery.refetch();
          }}
        />
      ) : null}
      {batchesQuery.data ? (
        <DataTable
          rows={batchesQuery.data}
          rowKey={(row) => recordId(row) || row.name}
          emptyTitle="No batches"
          emptyDescription="Create a batch and link it to a draft course."
          columns={[
            { key: 'name', header: 'Batch', render: (row) => <span className="font-semibold">{row.name}</span> },
            {
              key: 'course',
              header: 'Course',
              render: (row) => (typeof row.course === 'object' ? row.course?.title ?? '—' : '—'),
            },
            { key: 'start', header: 'Start date', render: (row) => formatDate(row.schedule?.startDate) },
            { key: 'end', header: 'End date', render: (row) => formatDate(row.schedule?.endDate) },
            {
              key: 'deadline',
              header: 'Admission last date',
              render: (row) => formatDate(typeof row.course === 'object' ? row.course?.admissionDeadline : undefined),
            },
            { key: 'time', header: 'Class time', render: (row) => row.schedule?.timeSlot || '—' },
            { key: 'days', header: 'Class days', render: (row) => formatClassDays(row.schedule?.days) },
            { key: 'status', header: 'Status', render: (row) => batchStatusLabel(row.status) },
            {
              key: 'actions',
              header: 'Edit',
              render: (row) => (
                <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                  Edit
                </Button>
              ),
            },
          ]}
        />
      ) : null}

      <Modal open={createOpen} title="Add batch" onClose={() => setCreateOpen(false)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (form.days.length === 0) {
              setFormError('Select at least one class day.');
              return;
            }
            createMutation.mutate();
          }}
        >
          {fields}
          <p className="text-sm text-muted">Admission last date will be one day before the batch start date.</p>
          <FormError message={formError} />
          <Button type="submit" loading={createMutation.isPending}>
            Link batch and activate course
          </Button>
        </form>
      </Modal>

      <Modal open={Boolean(editing)} title="Edit batch" onClose={() => setEditing(null)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (form.days.length === 0) {
              setFormError('Select at least one class day.');
              return;
            }
            updateMutation.mutate();
          }}
        >
          {fields}
          <FormError message={formError} />
          <Button type="submit" loading={updateMutation.isPending}>
            Save batch
          </Button>
        </form>
      </Modal>
    </div>
  );
}
