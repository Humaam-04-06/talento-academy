import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import { compactErrors, hasErrors, validateRequired } from '@/utils/validation';
import { fetchAdminCourses } from '@/services/courseApi';
import {
  createEnrollment,
  fetchEnrollments,
  fetchStudents,
  updateEnrollmentStatus,
} from '@/services/enrollmentApi';

export function AdminEnrollmentsPage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const enrollmentsQuery = useQuery({ queryKey: ['admin-enrollments'], queryFn: () => fetchEnrollments(token) });
  const studentsQuery = useQuery({ queryKey: ['admin-students'], queryFn: () => fetchStudents(token) });
  const coursesQuery = useQuery({ queryKey: ['admin-courses'], queryFn: () => fetchAdminCourses(token) });

  const createMutation = useMutation({
    mutationFn: () => createEnrollment({ studentId, courseId }, token),
    onSuccess: async () => {
      setFormError(undefined);
      toast.success('Enrollment created', 'The student enrollment is now pending activation.');
      await queryClient.invalidateQueries({ queryKey: ['admin-enrollments'] });
    },
    onError: (error) => {
      const message = errorMessage(error, 'Enrollment could not be created.');
      setFormError(message);
      toast.error('Enrollment could not be created', message);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'COMPLETED' | 'DROPPED' }) =>
      updateEnrollmentStatus(id, status, token),
    onSuccess: async () => {
      toast.success('Enrollment updated', 'The enrollment status was saved.');
      await queryClient.invalidateQueries({ queryKey: ['admin-enrollments'] });
    },
    onError: (error) => toast.error('Enrollment could not be updated', errorMessage(error, 'Status update failed.')),
  });

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Admin</p>
      <h1 className="mt-3 font-display text-4xl">Enrollment Management</h1>
      <p className="mt-3 max-w-2xl text-muted">Admission approval does not activate enrollment. Activate access here.</p>
      <form
        className="mt-8 grid gap-4 rounded-[28px] border border-line bg-charcoal p-5 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const errors = compactErrors({
            studentId: validateRequired(studentId, 'Select a student.'),
            courseId: validateRequired(courseId, 'Select a course.'),
          });
          setFieldErrors(errors as Record<string, string>);
          if (hasErrors(errors)) return;
          createMutation.mutate();
        }}
      >
        <Select
          label="Student"
          error={fieldErrors.studentId}
          value={studentId}
          onChange={(event) => setStudentId(event.target.value)}
          options={[
            { label: 'Select a student', value: '' },
            ...(studentsQuery.data ?? []).map((student) => ({ label: student.name, value: student.id })),
          ]}
        />
        <Select
          label="Course"
          error={fieldErrors.courseId}
          value={courseId}
          onChange={(event) => setCourseId(event.target.value)}
          options={[
            { label: 'Select a course', value: '' },
            ...(coursesQuery.data ?? []).map((course) => ({ label: course.title, value: course.id })),
          ]}
        />
        <div className="md:col-span-2">
          <FormError message={formError} />
          <Button className="mt-3" type="submit" loading={createMutation.isPending}>
            Create pending enrollment
          </Button>
        </div>
      </form>
      <div className="mt-8 grid gap-4">
        {enrollmentsQuery.isLoading ? <Skeleton className="h-32" /> : null}
        {enrollmentsQuery.isError ? (
          <ErrorState
            title="Enrollments could not be loaded"
            description="The enrollment API did not return records."
            onRetry={() => {
              void enrollmentsQuery.refetch();
            }}
          />
        ) : null}
        {enrollmentsQuery.data?.length === 0 ? (
          <EmptyState title="No enrollments" description="Approved students can be placed into enrollments here." />
        ) : null}
        {enrollmentsQuery.data?.map((enrollment) => {
          const id = enrollment._id ?? enrollment.id ?? '';
          return (
            <article key={id} className="rounded-[28px] border border-line bg-charcoal p-5">
              <h2 className="font-display text-2xl">
                {typeof enrollment.student === 'object' ? enrollment.student?.name : 'Student'}
              </h2>
              <p className="mt-2 text-sm text-muted">
                {typeof enrollment.course === 'object' ? enrollment.course?.title : 'Course'} · {enrollment.status}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => statusMutation.mutate({ id, status: 'ACTIVE' })}>
                  Activate
                </Button>
                <Button size="sm" variant="outline" onClick={() => statusMutation.mutate({ id, status: 'COMPLETED' })}>
                  Complete
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
