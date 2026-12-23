import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { ActionMenu } from '@/components/ui/ActionMenu';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { DateField, TimeField } from '@/components/ui/DateField';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/TableSkeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { useMentors } from '@/hooks/useCatalogue';
import {
  archiveAdminWorkshop,
  closeAdminWorkshop,
  createAdminWorkshop,
  deleteAdminWorkshop,
  fetchAdminWorkshops,
  publishAdminWorkshop,
  updateAdminWorkshop,
  type AdminWorkshop,
} from '@/services/workshopApi';
import { combineDateAndTime, formatDateTime, toDateInput, toTimeInput } from '@/utils/datetime';
import { errorMessage } from '@/utils/errors';
import { compactErrors, hasErrors, validateImageFile, validateLength, validateRequired } from '@/utils/validation';

const emptyForm = {
  title: '',
  description: '',
  format: 'online',
  mentor: '',
  thumbnail: '',
  startDate: '',
  startTime: '17:00',
  endDate: '',
  timeSlot: '17:00 - 19:00',
};

function mentorId(workshop: AdminWorkshop): string {
  if (!workshop.mentor) return '';
  if (typeof workshop.mentor === 'string') return workshop.mentor;
  return workshop.mentor.id ?? workshop.mentor._id ?? '';
}

function mentorName(workshop: AdminWorkshop): string {
  if (!workshop.mentor || typeof workshop.mentor === 'string') return 'Mentor pending';
  return workshop.mentor.name ?? 'Mentor pending';
}

function workshopStatusLabel(status?: string): string {
  if (status === 'PUBLISHED') return 'Published';
  if (status === 'CLOSED') return 'Closed';
  if (status === 'ARCHIVED') return 'Archived';
  return 'Draft';
}

export function AdminWorkshopsPage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const mentorsQuery = useMentors();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminWorkshop | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [thumbnailError, setThumbnailError] = useState<string>();

  const workshopsQuery = useQuery({
    queryKey: ['admin-workshops'],
    queryFn: () => fetchAdminWorkshops(token),
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-workshops'] });
    await queryClient.invalidateQueries({ queryKey: ['workshops'] });
  };

  const payload = () => ({
    title: form.title.trim(),
    description: form.description.trim(),
    format: form.format,
    mentor: form.mentor,
    thumbnail: form.thumbnail,
    schedule: {
      startDate: combineDateAndTime(form.startDate, form.startTime),
      endDate: form.endDate ? combineDateAndTime(form.endDate, form.startTime) : undefined,
      timeSlot: form.timeSlot.trim(),
      timezone: 'Asia/Karachi',
    },
  });

  const validateWorkshopForm = () => {
    const errors = compactErrors({
      title: validateLength(form.title, 3, 120, 'Enter a workshop title of at least 3 characters.', 'Title cannot exceed 120 characters.'),
      description: validateLength(form.description, 20, 2000, 'Enter a description of at least 20 characters.', 'Description cannot exceed 2000 characters.'),
      mentor: validateRequired(form.mentor, 'Select a mentor.'),
      startDate: validateRequired(form.startDate, 'Select a workshop date.'),
      startTime: validateRequired(form.startTime, 'Select a workshop time.'),
    });
    setFieldErrors(errors as Record<string, string>);
    return !hasErrors(errors);
  };

  const createMutation = useMutation({
    mutationFn: () => createAdminWorkshop(payload(), token),
    onSuccess: async () => {
      setForm(emptyForm);
      setFormError(undefined);
      setOpen(false);
      toast.success('Workshop created', 'The workshop is saved as a draft until you publish it.');
      await refresh();
    },
    onError: (error) => {
      const message = errorMessage(error, 'Workshop could not be created.');
      setFormError(message);
      toast.error('Workshop could not be created', message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => updateAdminWorkshop(editing?.id ?? '', payload(), token),
    onSuccess: async () => {
      setEditing(null);
      setForm(emptyForm);
      setFormError(undefined);
      toast.success('Workshop updated', 'The workshop details were saved.');
      await refresh();
    },
    onError: (error) => {
      const message = errorMessage(error, 'Workshop could not be updated.');
      setFormError(message);
      toast.error('Workshop could not be updated', message);
    },
  });

  const actionMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'publish' | 'close' | 'archive' | 'delete' }) => {
      if (action === 'publish') return publishAdminWorkshop(id, token);
      if (action === 'close') return closeAdminWorkshop(id, token);
      if (action === 'archive') return archiveAdminWorkshop(id, token);
      return deleteAdminWorkshop(id, token);
    },
    onSuccess: async (_data, variables) => {
      toast.success('Workshop updated', `The workshop was ${variables.action === 'delete' ? 'deleted' : `${variables.action}ed`}.`);
      await refresh();
    },
    onError: (error) => toast.error('Workshop action failed', errorMessage(error, 'The workshop could not be updated.')),
  });

  const openCreate = () => {
    setForm(emptyForm);
    setFormError(undefined);
    setFieldErrors({});
    setThumbnailError(undefined);
    setOpen(true);
  };

  const openEdit = (workshop: AdminWorkshop) => {
    setEditing(workshop);
    setForm({
      title: workshop.title,
      description: workshop.description,
      format: workshop.format,
      mentor: mentorId(workshop),
      thumbnail: workshop.thumbnail ?? '',
      startDate: toDateInput(workshop.schedule?.startDate),
      startTime: toTimeInput(workshop.schedule?.startDate) || '17:00',
      endDate: toDateInput(workshop.schedule?.endDate),
      timeSlot: workshop.schedule?.timeSlot ?? '',
    });
    setFormError(undefined);
    setFieldErrors({});
    setThumbnailError(undefined);
  };

  const fields = (
    <>
      <Input label="Title" value={form.title} error={fieldErrors.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
      <Textarea
        label="Description"
        value={form.description}
        error={fieldErrors.description}
        onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
      />
      <Select
        label="Mentor"
        value={form.mentor}
        error={fieldErrors.mentor}
        onChange={(event) => setForm((current) => ({ ...current, mentor: event.target.value }))}
        options={[
          { label: mentorsQuery.data?.length ? 'Select a mentor' : 'No mentors available', value: '' },
          ...(mentorsQuery.data ?? []).map((mentor) => ({ label: mentor.name, value: mentor.id })),
        ]}
      />
      <Select
        label="Format"
        value={form.format}
        onChange={(event) => setForm((current) => ({ ...current, format: event.target.value }))}
        options={[
          { label: 'Online', value: 'online' },
          { label: 'In person', value: 'in-person' },
          { label: 'Hybrid', value: 'hybrid' },
        ]}
      />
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
          onChange={(value) => setForm((current) => ({ ...current, startTime: value }))}
        />
      </div>
      <DateField
        label="End date"
        value={form.endDate}
        min={form.startDate || undefined}
        onChange={(value) => setForm((current) => ({ ...current, endDate: value }))}
      />
      <Input
        label="Time slot"
        value={form.timeSlot}
        onChange={(event) => setForm((current) => ({ ...current, timeSlot: event.target.value }))}
        placeholder="17:00 - 19:00"
      />
      <div className="grid gap-2">
        <label className="text-sm font-medium text-warm" htmlFor="workshop-thumbnail">
          Thumbnail image
        </label>
        <input
          id="workshop-thumbnail"
          type="file"
          accept="image/*"
          className="text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-lime file:px-4 file:py-2 file:text-sm file:font-semibold file:text-matte"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const imageError = validateImageFile(file, 3_000_000, 'Thumbnail');
            if (imageError) {
              setThumbnailError(imageError);
              event.target.value = '';
              return;
            }
            const reader = new FileReader();
            reader.onload = () => {
              setThumbnailError(undefined);
              setForm((current) => ({ ...current, thumbnail: String(reader.result ?? '') }));
            };
            reader.readAsDataURL(file);
          }}
        />
        {thumbnailError ? <p className="text-sm text-red-300">{thumbnailError}</p> : null}
        {form.thumbnail ? <img src={form.thumbnail} alt="Workshop thumbnail preview" className="aspect-square w-40 rounded-2xl object-cover" /> : null}
      </div>
    </>
  );

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Workshops"
        description="Create workshops, publish them to the public catalogue, and close or archive sessions when they finish."
        action={<Button onClick={openCreate}>Add workshop</Button>}
      />
      {workshopsQuery.isLoading ? <TableSkeleton /> : null}
      {workshopsQuery.isError ? (
        <ErrorState
          title="Workshops could not be loaded"
          description="The admin workshop API did not return records."
          onRetry={() => {
            void workshopsQuery.refetch();
          }}
        />
      ) : null}
      {workshopsQuery.data ? (
        <DataTable
          rows={workshopsQuery.data}
          rowKey={(row) => row.id}
          emptyTitle="No workshops"
          emptyDescription="Create a workshop, then publish it to the public workshops page."
          columns={[
            {
              key: 'title',
              header: 'Workshop',
              render: (row) => (
                <span className="flex items-center gap-3">
                  {row.thumbnail ? <img src={row.thumbnail} alt="" className="h-10 w-14 rounded-lg object-cover" /> : null}
                  <span className="font-semibold">{row.title}</span>
                </span>
              ),
            },
            { key: 'mentor', header: 'Mentor', render: (row) => mentorName(row) },
            { key: 'format', header: 'Format', render: (row) => row.format },
            { key: 'schedule', header: 'Schedule', render: (row) => formatDateTime(row.schedule?.startDate) },
            { key: 'status', header: 'Status', render: (row) => workshopStatusLabel(row.status) },
            {
              key: 'actions',
              header: 'Actions',
              render: (row) => (
                <ActionMenu
                  items={[
                    { label: 'Edit', onClick: () => openEdit(row) },
                    { label: 'Publish', onClick: () => actionMutation.mutate({ id: row.id, action: 'publish' }) },
                    { label: 'Close', onClick: () => actionMutation.mutate({ id: row.id, action: 'close' }) },
                    { label: 'Archive', onClick: () => actionMutation.mutate({ id: row.id, action: 'archive' }) },
                    {
                      label: 'Delete',
                      tone: 'danger',
                      onClick: () => {
                        if (window.confirm(`Delete ${row.title}?`)) {
                          actionMutation.mutate({ id: row.id, action: 'delete' });
                        }
                      },
                    },
                  ]}
                />
              ),
            },
          ]}
        />
      ) : null}

      <Modal open={open} title="Add workshop" description="New workshops stay in draft until you publish them." onClose={() => setOpen(false)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!validateWorkshopForm()) return;
            createMutation.mutate();
          }}
        >
          {fields}
          <FormError message={formError} />
          <Button type="submit" loading={createMutation.isPending}>
            Save draft workshop
          </Button>
        </form>
      </Modal>

      <Modal open={Boolean(editing)} title="Edit workshop" description="Update the workshop details, schedule, and thumbnail." onClose={() => setEditing(null)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!validateWorkshopForm()) return;
            updateMutation.mutate();
          }}
        >
          {fields}
          <FormError message={formError} />
          <Button type="submit" loading={updateMutation.isPending}>
            Save workshop
          </Button>
        </form>
      </Modal>
    </div>
  );
}
