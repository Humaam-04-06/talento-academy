import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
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
import { fetchAdminCourses } from '@/services/courseApi';
import { assignTeacher, fetchTeachers, inviteTeacher } from '@/services/teacherApi';
import { formatDate } from '@/utils/datetime';

export function AdminTeachersPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [inviteLink, setInviteLink] = useState<string>();
  const [formError, setFormError] = useState<string>();

  const teachersQuery = useQuery({ queryKey: ['admin-teachers'], queryFn: () => fetchTeachers(token) });
  const coursesQuery = useQuery({ queryKey: ['admin-courses'], queryFn: () => fetchAdminCourses(token) });

  const inviteMutation = useMutation({
    mutationFn: () => inviteTeacher({ name, email, bio }, token),
    onSuccess: async (result) => {
      const link = `${window.location.origin}/teacher/accept-invite?token=${encodeURIComponent(result.invitationToken)}`;
      setInviteLink(link);
      setFormError(undefined);
      setName('');
      setEmail('');
      setBio('');
      await queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
    },
    onError: (error) => {
      setFormError(error instanceof ApiError ? error.message : 'Teacher invitation failed.');
    },
  });

  const assignMutation = useMutation({
    mutationFn: () => assignTeacher({ teacherId, courseId }, token),
    onSuccess: async () => {
      setFormError(undefined);
      setAssignOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
    },
    onError: (error) => {
      setFormError(error instanceof ApiError ? error.message : 'Course assignment failed.');
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Teachers"
        description="Faculty records appear in a table. Add Teachers opens a modal that creates an invitation link."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setAssignOpen(true)}>
              Assign course
            </Button>
            <Button
              onClick={() => {
                setInviteOpen(true);
                setInviteLink(undefined);
                setFormError(undefined);
              }}
            >
              Add Teachers
            </Button>
          </div>
        }
      />
      {teachersQuery.isLoading ? <Skeleton className="h-40" /> : null}
      {teachersQuery.isError ? (
        <ErrorState
          title="Teachers could not be loaded"
          description="The teacher management API is unavailable."
          onRetry={() => {
            void teachersQuery.refetch();
          }}
        />
      ) : null}
      {teachersQuery.data ? (
        <DataTable
          rows={teachersQuery.data}
          rowKey={(row) => row.id}
          emptyTitle="No teachers yet"
          emptyDescription="Invited teachers will appear here after an invitation is created."
          columns={[
            {
              key: 'name',
              header: 'Teacher',
              render: (row) => (
                <div>
                  <p className="font-semibold">{row.name}</p>
                  <p className="text-xs text-muted">{row.email}</p>
                </div>
              ),
            },
            { key: 'status', header: 'Status', render: (row) => row.status },
            { key: 'phone', header: 'Phone', render: (row) => row.profile?.phone || '—' },
            {
              key: 'expertise',
              header: 'Expertise',
              render: (row) => (row.profile?.expertise?.length ? row.profile.expertise.join(', ') : '—'),
            },
            {
              key: 'courses',
              header: 'Courses',
              render: (row) =>
                row.assignments?.length
                  ? row.assignments
                      .map((item) => (typeof item.course === 'object' ? item.course?.title : 'Course'))
                      .join(', ')
                  : 'Unassigned',
            },
            { key: 'joined', header: 'Added', render: (row) => formatDate(row.createdAt) },
          ]}
        />
      ) : null}

      <Modal open={inviteOpen} title="Add teacher" onClose={() => setInviteOpen(false)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            inviteMutation.mutate();
          }}
        >
          <Input label="Teacher name" value={name} onChange={(event) => setName(event.target.value)} />
          <Input label="Teacher email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          <Textarea label="Short bio" value={bio} onChange={(event) => setBio(event.target.value)} />
          <FormError message={formError} />
          <Button type="submit" loading={inviteMutation.isPending}>
            Create invite link
          </Button>
          {inviteLink ? (
            <div className="rounded-2xl border border-line bg-olive/40 p-4">
              <p className="text-sm text-mint">Share this one-time teacher invite link:</p>
              <p className="mt-2 break-all text-sm text-warm">{inviteLink}</p>
            </div>
          ) : null}
        </form>
      </Modal>

      <Modal open={assignOpen} title="Assign course" onClose={() => setAssignOpen(false)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            assignMutation.mutate();
          }}
        >
          <Select
            label="Teacher"
            value={teacherId}
            onChange={(event) => setTeacherId(event.target.value)}
            options={[
              { label: 'Select a teacher', value: '' },
              ...(teachersQuery.data ?? []).map((teacher) => ({ label: teacher.name, value: teacher.id })),
            ]}
          />
          <Select
            label="Course"
            value={courseId}
            onChange={(event) => setCourseId(event.target.value)}
            options={[
              { label: 'Select a course', value: '' },
              ...(coursesQuery.data ?? []).map((course) => ({ label: course.title, value: course.id })),
            ]}
          />
          <FormError message={formError} />
          <Button type="submit" loading={assignMutation.isPending}>
            Assign
          </Button>
        </form>
      </Modal>
    </div>
  );
}
