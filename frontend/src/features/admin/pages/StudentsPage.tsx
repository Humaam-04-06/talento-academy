import { useQuery } from '@tanstack/react-query';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchStudents } from '@/services/enrollmentApi';

export function AdminStudentsPage() {
  const { token } = useAuth();
  const studentsQuery = useQuery({
    queryKey: ['admin-students'],
    queryFn: () => fetchStudents(token),
  });

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Admin</p>
      <h1 className="mt-3 font-display text-4xl">Student Management</h1>
      <p className="mt-3 max-w-2xl text-muted">Student accounts load from authorized admin APIs only.</p>
      <div className="mt-8 grid gap-4">
        {studentsQuery.isLoading ? <Skeleton className="h-32" /> : null}
        {studentsQuery.isError ? (
          <ErrorState
            title="Students could not be loaded"
            description="The student management API is unavailable."
            onRetry={() => {
              void studentsQuery.refetch();
            }}
          />
        ) : null}
        {studentsQuery.data?.length === 0 ? (
          <EmptyState title="No students yet" description="Student accounts appear after registration or admission." />
        ) : null}
        {studentsQuery.data?.map((student) => (
          <article key={student.id} className="rounded-[28px] border border-line bg-charcoal p-5">
            <h2 className="font-display text-2xl">{student.name}</h2>
            <p className="mt-2 text-sm text-muted">
              {student.email} · {student.status} · {student.profile?.enrollmentStatus ?? 'No profile status'}
            </p>
            <p className="mt-1 text-sm text-muted">
              {student.profile?.city ?? 'City not provided'} · {student.profile?.educationLevel ?? 'Education not provided'}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
