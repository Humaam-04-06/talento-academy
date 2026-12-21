import { useQuery } from '@tanstack/react-query';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchMyEnrollments } from '@/services/enrollmentApi';

export function StudentCompletedPage() {
  const { token } = useAuth();
  const enrollmentsQuery = useQuery({
    queryKey: ['student-enrollments'],
    queryFn: () => fetchMyEnrollments(token),
  });
  const completed = (enrollmentsQuery.data ?? []).filter((item) => item.status === 'COMPLETED');

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Student</p>
      <h1 className="mt-3 font-display text-4xl">Completed Courses</h1>
      <div className="mt-8 grid gap-4">
        {enrollmentsQuery.isLoading ? <Skeleton className="h-32" /> : null}
        {enrollmentsQuery.isError ? (
          <ErrorState
            title="Completed courses could not be loaded"
            description="Completion is shown only when the academy server confirms it."
            onRetry={() => {
              void enrollmentsQuery.refetch();
            }}
          />
        ) : null}
        {enrollmentsQuery.data && completed.length === 0 ? (
          <EmptyState
            title="No completed courses"
            description="A course appears here only after completion is confirmed."
          />
        ) : null}
        {completed.map((enrollment) => (
          <article key={enrollment._id ?? enrollment.id} className="rounded-[28px] border border-line bg-charcoal p-5">
            <h2 className="font-display text-2xl">
              {typeof enrollment.course === 'object' ? enrollment.course?.title : 'Course'}
            </h2>
          </article>
        ))}
      </div>
    </div>
  );
}
