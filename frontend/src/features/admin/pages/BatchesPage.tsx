import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { DateField, TimeField } from '@/components/ui/DateField';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/TableSkeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import { createBatch, fetchBatches, updateBatch, type BatchRecord } from '@/services/batchApi';
import { fetchAdminCourses } from '@/services/courseApi';
import { fetchTeachers } from '@/services/teacherApi';
import { CLASS_DAYS, formatClassDays } from '@/data/classDays';
import { combineDateAndTime, formatDate, formatDateTime, recordId, toDateInput, toTimeInput } from '@/utils/datetime';
import { compactErrors, hasErrors, validateLength, validateRequired, validateTimeSlot } from '@/utils/validation';
import { batchStatusLabel } from '@/utils/statusLabels';
import { cn } from '@/utils/cn';

const emptyForm = {
  courseId: '',
  name: '',
  startDate: '',
  startTime: '',
  endDate: '',
  timeSlot: '',
  days: [] as string[],
  teacherId: '',
  status: 'UNDER_REGISTRATION',
};

export function AdminBatchesPage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<BatchRecord | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validateBatchForm = () => {
    const errors = compactErrors({
      courseId: validateRequired(form.courseId, 'Select a course.'),
      name: validateLength(form.name, 3, 80, 'Enter a batch name of at least 3 characters.', 'Batch name cannot exceed 80 characters.'),
      startDate: validateRequired(form.startDate, 'Select a start date.'),
      startTime: validateRequired(form.startTime, 'Select the start time.'),
      endDate: validateRequired(form.endDate, 'Select an end date.'),
      timeSlot: validateTimeSlot(form.timeSlot),
      days: form.days.length ? undefined : 'Select at least one class day.',
    });
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      errors.endDate = 'End date must be on or after the start date.';
    }
    setFieldErrors(errors as Record<string, string>);
    return !hasErrors(errors);
  };

  const batchesQuery = useQuery({ queryKey: ['admin-batches'], queryFn: () => fetchBatches(token) });
  const coursesQuery = useQuery({ queryKey: ['admin-courses'], queryFn: () => fetchAdminCourses(token) });
  const teachersQuery = useQuery({ queryKey: ['admin-teachers'], queryFn: () => fetchTeachers(token) });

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
          startDate: combineDateAndTime(form.startDate, form.startTime),
          endDate: form.endDate,
          timeSlot: form.timeSlot.trim() || form.startTime,
          days: form.days,
          teacherIds: form.teacherId ? [form.teacherId] : undefined,
        },
        token
      ),
    onSuccess: async () => {
      setForm(emptyForm);
      setFormError(undefined);
      setCreateOpen(false);
      toast.success('Batch created', 'The course is now linked to this batch.');
      await refresh();
    },
    onError: (error) => {
      const message = errorMessage(error, 'Batch could not be created.');
      setFormError(message);
      toast.error('Batch could not be created', message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      updateBatch(
        recordId(editing ?? {}),
        {
          courseId: form.courseId,
          name: form.name,
          startDate: combineDateAndTime(form.startDate, form.startTime),
          endDate: form.endDate,
          timeSlot: form.timeSlot.trim() || form.startTime,
          days: form.days,
          status: form.status,
        },
        token
      ),
    onSuccess: async () => {
      setEditing(null);
      setFormError(undefined);
      toast.success('Batch updated', 'The batch details were saved.');
      await refresh();
    },
    onError: (error) => {
      const message = errorMessage(error, 'Batch could not be updated.');
      setFormError(message);
      toast.error('Batch could not be updated', message);
    },
  });

  const openEdit = (batch: BatchRecord) => {
    setEditing(batch);
    setForm({
      courseId: typeof batch.course === 'object' ? batch.course?._id ?? '' : String(batch.course ?? ''),
      name: batch.name,
      startDate: toDateInput(batch.schedule?.startDate),
      startTime: toTimeInput(batch.schedule?.startDate),
      endDate: toDateInput(batch.schedule?.endDate),
      timeSlot: batch.schedule?.timeSlot ?? '',
      days: batch.schedule?.days ?? [],
      teacherId: '',
      status: batch.status,
    });
    setFormError(undefined);
  };

  const fields = (
    <>
      <Select
        label="Course"
        error={fieldErrors.courseId}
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
      <Input label="Batch name" value={form.name} error={fieldErrors.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
      <div className="grid items-start gap-4 md:grid-cols-2">
        <DateField
          label="Start date"
          value={form.startDate}
          error={fieldErrors.startDate}
          onChange={(value) => setForm((current) => ({ ...current, startDate: value }))}
        />
        <TimeField
          label="Start time"
          value={form.startTime}
          error={fieldErrors.startTime}
          onChange={(value) =>
            setForm((current) => ({
              ...current,
              startTime: value,
              timeSlot: current.timeSlot || value,
            }))
          }
        />
      </div>
      <DateField
        label="End date"
        value={form.endDate}
        min={form.startDate || undefined}
        error={fieldErrors.endDate}
        onChange={(value) => setForm((current) => ({ ...current, endDate: value }))}
      />
      <Input
        label="Class time"
        value={form.timeSlot}
        error={fieldErrors.timeSlot}
        onChange={(event) => setForm((current) => ({ ...current, timeSlot: event.target.value }))}
        placeholder="18:00 - 20:00"
      />
      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium text-warm">Class days</legend>
        {fieldErrors.days ? <p className="text-sm text-red-300">{fieldErrors.days}</p> : null}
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
      {!editing ? (
        <Select
          label="Assign teacher (optional)"
          value={form.teacherId}
          onChange={(event) => setForm((current) => ({ ...current, teacherId: event.target.value }))}
          options={[
            { label: 'Do not assign a teacher', value: '' },
            ...(teachersQuery.data ?? []).map((teacher) => ({ label: teacher.name, value: teacher.id })),
          ]}
        />
      ) : (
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
      )}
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
      {batchesQuery.isLoading ? <TableSkeleton /> : null}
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
            { key: 'start', header: 'Start date', render: (row) => formatDateTime(row.schedule?.startDate) },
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

      <Modal
        open={createOpen}
        title="Add batch"
        description="All batch fields are required. Teacher assignment is optional."
        onClose={() => setCreateOpen(false)}
      >
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!validateBatchForm()) {
              const message = 'Complete every required batch field before saving.';
              setFormError(message);
              toast.error('Missing batch details', message);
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

      <Modal open={Boolean(editing)} title="Edit batch" description="Update schedule, class days, and batch status." onClose={() => setEditing(null)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!validateBatchForm()) {
              const message = 'Complete every required batch field before saving.';
              setFormError(message);
              toast.error('Missing batch details', message);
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
