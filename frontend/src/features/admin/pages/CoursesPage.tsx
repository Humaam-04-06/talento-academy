import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { ActionMenu } from '@/components/ui/ActionMenu';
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
import { errorMessage } from '@/utils/errors';
import { compactErrors, hasErrors, validateImageFile, validateLength, validateRequired } from '@/utils/validation';
import { archiveAdminCourse, createAdminCourse, fetchAdminCourses, updateAdminCourse, type AdminCourse } from '@/services/courseApi';
import { formatDate } from '@/utils/datetime';
import { courseStatusLabel } from '@/utils/statusLabels';

const emptyForm = {
  title: '',
  description: '',
  category: '',
  duration: '',
  level: 'beginner',
  thumbnail: '',
};

export function AdminCoursesPage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCourse | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [thumbnailError, setThumbnailError] = useState<string>();

  const validateCourseForm = () => {
    const errors = compactErrors({
      title: validateLength(form.title, 3, 120, 'Enter a course title of at least 3 characters.', 'Title cannot exceed 120 characters.'),
      description: validateLength(form.description, 20, 2000, 'Enter a description of at least 20 characters.', 'Description cannot exceed 2000 characters.'),
      category: validateLength(form.category, 2, 60, 'Enter a category.', 'Category cannot exceed 60 characters.'),
      duration: validateLength(form.duration, 2, 40, 'Enter the course duration.', 'Duration cannot exceed 40 characters.'),
      level: validateRequired(form.level, 'Select a course level.'),
    });
    setFieldErrors(errors as Record<string, string>);
    return !hasErrors(errors);
  };

  const coursesQuery = useQuery({
    queryKey: ['admin-courses'],
    queryFn: () => fetchAdminCourses(token),
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
  };

  const createMutation = useMutation({
    mutationFn: () => createAdminCourse(form, token),
    onSuccess: async () => {
      setForm(emptyForm);
      setFormError(undefined);
      setOpen(false);
      toast.success('Course created', 'The draft course is ready for curriculum and batch linking.');
      await refresh();
    },
    onError: (error) => {
      const message = errorMessage(error, 'Course could not be created.');
      setFormError(message);
      toast.error('Course could not be created', message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => updateAdminCourse(editing?.id ?? '', form, token),
    onSuccess: async () => {
      setEditing(null);
      setForm(emptyForm);
      setFormError(undefined);
      toast.success('Course updated', 'The course details were saved.');
      await refresh();
    },
    onError: (error) => {
      const message = errorMessage(error, 'Course could not be updated.');
      setFormError(message);
      toast.error('Course could not be updated', message);
    },
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => archiveAdminCourse(id, token),
    onSuccess: async () => {
      toast.success('Course deleted', 'The course was removed from the academy catalogue.');
      await refresh();
    },
    onError: (error) => toast.error('Course could not be deleted', errorMessage(error, 'Delete failed.')),
  });

  const openCreate = () => {
    setForm(emptyForm);
    setFormError(undefined);
    setFieldErrors({});
    setThumbnailError(undefined);
    setOpen(true);
  };

  const openEdit = (course: AdminCourse) => {
    setEditing(course);
    setForm({
      title: course.title,
      description: course.description,
      category: course.category,
      duration: course.duration,
      level: course.level ?? 'beginner',
      thumbnail: course.thumbnail ?? '',
    });
    setFormError(undefined);
    setFieldErrors({});
    setThumbnailError(undefined);
  };

  const thumbnailField = (
    <div className="grid gap-2">
      <label className="text-sm font-medium text-warm" htmlFor="course-thumbnail">
        Thumbnail image
      </label>
      <input
        id="course-thumbnail"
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
      {form.thumbnail ? (
        <img src={form.thumbnail} alt="Course thumbnail preview" className="aspect-square w-40 rounded-2xl object-cover" />
      ) : null}
    </div>
  );

  const fields = (
    <>
      <Input label="Title" value={form.title} error={fieldErrors.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
      <Textarea
        label="Description"
        value={form.description}
        error={fieldErrors.description}
        onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
      />
      <Input label="Category" value={form.category} error={fieldErrors.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} />
      <Input label="Duration" value={form.duration} error={fieldErrors.duration} onChange={(event) => setForm((current) => ({ ...current, duration: event.target.value }))} />
      {thumbnailField}
      <Select
        label="Level"
        value={form.level}
        error={fieldErrors.level}
        onChange={(event) => setForm((current) => ({ ...current, level: event.target.value }))}
        options={[
          { label: 'Beginner', value: 'beginner' },
          { label: 'Intermediate', value: 'intermediate' },
          { label: 'Advanced', value: 'advanced' },
        ]}
      />
    </>
  );

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Courses"
        description="New courses stay in draft until a batch is linked from the batches section."
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/courses/curriculum" className="inline-flex h-11 items-center rounded-full border border-line px-5 text-sm">
              Curriculum
            </Link>
            <Button onClick={openCreate}>Add Course</Button>
          </div>
        }
      />
      {coursesQuery.isLoading ? <TableSkeleton /> : null}
      {coursesQuery.isError ? (
        <ErrorState
          title="Courses could not be loaded"
          description="The admin course API did not return records."
          onRetry={() => {
            void coursesQuery.refetch();
          }}
        />
      ) : null}
      {coursesQuery.data ? (
        <DataTable
          rows={coursesQuery.data}
          rowKey={(row) => row.id}
          emptyTitle="No courses"
          emptyDescription="Create a draft course, then link a batch to activate it."
          columns={[
            {
              key: 'title',
              header: 'Course',
              render: (row) => (
                <span className="flex items-center gap-3">
                  {row.thumbnail ? <img src={row.thumbnail} alt="" className="h-10 w-14 rounded-lg object-cover" /> : null}
                  <span className="font-semibold">{row.title}</span>
                </span>
              ),
            },
            { key: 'category', header: 'Category', render: (row) => row.category },
            { key: 'level', header: 'Level', render: (row) => row.level },
            { key: 'duration', header: 'Duration', render: (row) => row.duration },
            { key: 'status', header: 'Status', render: (row) => courseStatusLabel(row.status) },
            {
              key: 'admission',
              header: 'Admission',
              render: (row) =>
                row.status === 'DRAFT'
                  ? 'Opens after a batch is linked'
                  : row.admissionOpen
                    ? `Open until ${formatDate(row.admissionDeadline)}`
                    : 'Closed',
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (row) => (
                <ActionMenu
                  items={[
                    { label: 'Edit', onClick: () => openEdit(row) },
                    {
                      label: 'Delete',
                      tone: 'danger',
                      onClick: () => {
                        if (window.confirm(`Delete ${row.title}?`)) {
                          archiveMutation.mutate(row.id);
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

      <Modal open={open} title="Add course" description="New courses stay in draft until a batch is linked." onClose={() => setOpen(false)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!validateCourseForm()) return;
            createMutation.mutate();
          }}
        >
          {fields}
          <FormError message={formError} />
          <Button type="submit" loading={createMutation.isPending}>
            Save draft course
          </Button>
        </form>
      </Modal>

      <Modal open={Boolean(editing)} title="Edit course" description="Update the public course details and thumbnail." onClose={() => setEditing(null)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!validateCourseForm()) return;
            updateMutation.mutate();
          }}
        >
          {fields}
          <FormError message={formError} />
          <Button type="submit" loading={updateMutation.isPending}>
            Save course
          </Button>
        </form>
      </Modal>
    </div>
  );
}
