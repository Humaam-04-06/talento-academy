import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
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
import { archiveAdminCourse, createAdminCourse, fetchAdminCourses } from '@/services/courseApi';
import { formatDate } from '@/utils/datetime';
import { courseStatusLabel } from '@/utils/statusLabels';

export function AdminCoursesPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [duration, setDuration] = useState('');
  const [level, setLevel] = useState('beginner');
  const [thumbnail, setThumbnail] = useState('');
  const [formError, setFormError] = useState<string>();

  const coursesQuery = useQuery({
    queryKey: ['admin-courses'],
    queryFn: () => fetchAdminCourses(token),
  });

  const createMutation = useMutation({
    mutationFn: () => createAdminCourse({ title, description, category, duration, level, thumbnail }, token),
    onSuccess: async () => {
      setTitle('');
      setDescription('');
      setCategory('');
      setDuration('');
      setThumbnail('');
      setFormError(undefined);
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
    },
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Course could not be created.'),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => archiveAdminCourse(id, token),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
    },
  });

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
            <Button onClick={() => setOpen(true)}>Add Course</Button>
          </div>
        }
      />
      {coursesQuery.isLoading ? <Skeleton className="h-40" /> : null}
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
              render: (row) => (row.admissionOpen ? `Open until ${formatDate(row.admissionDeadline)}` : 'Closed'),
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (row) => (
                <Button size="sm" variant="outline" loading={archiveMutation.isPending} onClick={() => archiveMutation.mutate(row.id)}>
                  Archive
                </Button>
              ),
            },
          ]}
        />
      ) : null}

      <Modal open={open} title="Add course" onClose={() => setOpen(false)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createMutation.mutate();
          }}
        >
          <Input label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <Textarea label="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
          <Input label="Category" value={category} onChange={(event) => setCategory(event.target.value)} />
          <Input label="Duration" value={duration} onChange={(event) => setDuration(event.target.value)} />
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
                if (file.size > 3_000_000) {
                  setFormError('Choose a thumbnail smaller than 3MB.');
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                  setFormError(undefined);
                  setThumbnail(String(reader.result ?? ''));
                };
                reader.readAsDataURL(file);
              }}
            />
            {thumbnail ? <img src={thumbnail} alt="Course thumbnail preview" className="h-28 w-full rounded-2xl object-cover" /> : null}
          </div>
          <Select
            label="Level"
            value={level}
            onChange={(event) => setLevel(event.target.value)}
            options={[
              { label: 'Beginner', value: 'beginner' },
              { label: 'Intermediate', value: 'intermediate' },
              { label: 'Advanced', value: 'advanced' },
            ]}
          />
          <FormError message={formError} />
          <Button type="submit" loading={createMutation.isPending}>
            Save draft course
          </Button>
        </form>
      </Modal>
    </div>
  );
}
