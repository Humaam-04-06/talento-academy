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
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { fetchAdminCourses } from '@/services/courseApi';
import { assignTeacher, fetchTeachers, inviteTeacher, type TeacherRecord } from '@/services/teacherApi';
import { formatDate } from '@/utils/datetime';
import { errorMessage } from '@/utils/errors';
import { compactErrors, hasErrors, validateEmail, validateLength, validateName } from '@/utils/validation';

function assignedCourseIds(teacher?: TeacherRecord): Set<string> {
  const ids = new Set<string>();
  for (const assignment of teacher?.assignments ?? []) {
    if (typeof assignment.course === 'object' && assignment.course) {
      const id = assignment.course.id ?? assignment.course._id;
      if (id) ids.add(String(id));
    } else if (typeof assignment.course === 'string' && assignment.course) {
      ids.add(assignment.course);
    }
  }
  return ids;
}

function assignedCourseTitles(teacher: TeacherRecord): string[] {
  return (teacher.assignments ?? [])
    .map((item) => (typeof item.course === 'object' ? item.course?.title : undefined))
    .filter((title): title is string => Boolean(title));
}

export function AdminTeachersPage() {
  const { token } = useAuth();
  const toast = useToast();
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const teachersQuery = useQuery({ queryKey: ['admin-teachers'], queryFn: () => fetchTeachers(token) });
  const coursesQuery = useQuery({ queryKey: ['admin-courses'], queryFn: () => fetchAdminCourses(token) });

  const selectedTeacher = (teachersQuery.data ?? []).find((teacher) => teacher.id === teacherId);
  const unassignedCourses = useMemo(() => {
    if (!selectedTeacher) return [];
    const taken = assignedCourseIds(selectedTeacher);
    return (coursesQuery.data ?? []).filter((course) => !taken.has(course.id));
  }, [coursesQuery.data, selectedTeacher]);

  const inviteMutation = useMutation({
    mutationFn: () => inviteTeacher({ name, email, bio }, token),
    onSuccess: async (result) => {
      const link = `${window.location.origin}/teacher/accept-invite?token=${encodeURIComponent(result.invitationToken)}`;
      setInviteLink(link);
      setFormError(undefined);
      setName('');
      setEmail('');
      setBio('');
      toast.success('Teacher invited', 'Share the one-time invite link with the teacher.');
      await queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
    },
    onError: (error) => {
      const message = errorMessage(error, 'Teacher invitation failed.');
      setFormError(message);
      toast.error('Invitation failed', message);
    },
  });

  const assignMutation = useMutation({
    mutationFn: () => assignTeacher({ teacherId, courseId }, token),
    onSuccess: async () => {
      setFormError(undefined);
      setAssignOpen(false);
      setTeacherId('');
      setCourseId('');
      toast.success('Course assigned', 'The assigned course count has been updated.');
      await queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
    },
    onError: (error) => {
      const message = errorMessage(error, 'Course assignment failed.');
      setFormError(message);
      toast.error('Assignment failed', message);
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Teachers"
        description="Invite faculty, assign courses, and track how many courses each teacher currently holds."
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setAssignOpen(true);
                setTeacherId('');
                setCourseId('');
                setFormError(undefined);
              }}
            >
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
      {teachersQuery.isError ? (
        <ErrorState
          title="Teachers could not be loaded"
          description="The teacher management API is unavailable."
          onRetry={() => {
            void teachersQuery.refetch();
          }}
        />
      ) : (
        <DataTable
          loading={teachersQuery.isLoading}
          rows={teachersQuery.data ?? []}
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
              key: 'assignedCount',
              header: 'Assigned courses',
              render: (row) => (
                <span className="inline-flex min-w-10 items-center justify-center rounded-full bg-lime/15 px-3 py-1 text-sm font-semibold text-lime">
                  {assignedCourseIds(row).size}
                </span>
              ),
            },
            {
              key: 'courses',
              header: 'Courses',
              render: (row) => {
                const titles = assignedCourseTitles(row);
                return titles.length ? titles.join(', ') : 'Unassigned';
              },
            },
            { key: 'joined', header: 'Added', render: (row) => formatDate(row.createdAt) },
          ]}
        />
      )}

      <Modal
        open={inviteOpen}
        title="Add teacher"
        description="Create a pending teacher account and share the invitation link."
        onClose={() => setInviteOpen(false)}
      >
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const errors = compactErrors({
              name: validateName(name, 'teacher name'),
              email: validateEmail(email),
              bio: bio.trim() ? validateLength(bio, 10, 500, 'Enter a short bio of at least 10 characters.', 'Bio cannot exceed 500 characters.') : undefined,
            });
            setFieldErrors(errors as Record<string, string>);
            if (hasErrors(errors)) return;
            inviteMutation.mutate();
          }}
        >
          <Input label="Teacher name" value={name} error={fieldErrors.name} onChange={(event) => setName(event.target.value)} />
          <Input label="Teacher email" type="email" value={email} error={fieldErrors.email} onChange={(event) => setEmail(event.target.value)} />
          <Textarea label="Short bio" value={bio} error={fieldErrors.bio} onChange={(event) => setBio(event.target.value)} />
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

      <Modal
        open={assignOpen}
        title="Assign course"
        description="Only courses that are not already assigned to the selected teacher are listed."
        onClose={() => setAssignOpen(false)}
      >
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const errors = compactErrors({
              teacherId: teacherId ? undefined : 'Select a teacher.',
              courseId: courseId ? undefined : 'Select an unassigned course.',
            });
            setFieldErrors(errors as Record<string, string>);
            if (hasErrors(errors)) {
              const message = 'Select a teacher and an unassigned course.';
              setFormError(message);
              toast.error('Assignment incomplete', message);
              return;
            }
            assignMutation.mutate();
          }}
        >
          <Select
            label="Teacher"
            error={fieldErrors.teacherId}
            value={teacherId}
            onChange={(event) => {
              setTeacherId(event.target.value);
              setCourseId('');
              setFormError(undefined);
            }}
            options={[
              { label: 'Select a teacher', value: '' },
              ...(teachersQuery.data ?? []).map((teacher) => ({ label: teacher.name, value: teacher.id })),
            ]}
          />
          <Select
            label="Course"
            error={fieldErrors.courseId}
            value={courseId}
            disabled={!teacherId}
            onChange={(event) => setCourseId(event.target.value)}
            options={[
              {
                label: !teacherId
                  ? 'Select a teacher first'
                  : unassignedCourses.length === 0
                    ? 'No unassigned courses'
                    : 'Select an unassigned course',
                value: '',
              },
              ...unassignedCourses.map((course) => ({ label: course.title, value: course.id })),
            ]}
          />
          {teacherId ? (
            <p className="text-sm text-muted">
              Currently assigned: {assignedCourseIds(selectedTeacher).size}{' '}
              {assignedCourseIds(selectedTeacher).size === 1 ? 'course' : 'courses'}
            </p>
          ) : null}
          <FormError message={formError} />
          <Button type="submit" loading={assignMutation.isPending} disabled={!teacherId || unassignedCourses.length === 0}>
            Assign
          </Button>
        </form>
      </Modal>
    </div>
  );
}
