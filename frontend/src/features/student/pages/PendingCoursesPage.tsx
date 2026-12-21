import { useQuery } from '@tanstack/react-query';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchMyAdmissions } from '@/services/admissionApi';
import { fetchMyEnrollments } from '@/services/enrollmentApi';

export function StudentPendingPage() {
  const { token } = useAuth();
  const admissionsQuery = useQuery({ queryKey: ['admission-me'], queryFn: () => fetchMyAdmissions(token) });
  const enrollmentsQuery = useQuery({ queryKey: ['student-enrollments'], queryFn: () => fetchMyEnrollments(token) });

  const pendingAdmissions = (admissionsQuery.data ?? []).filter((item) => item.status !== 'APPROVED' && item.status !== 'REJECTED');
  const pendingEnrollments = (enrollmentsQuery.data ?? []).filter((item) => item.status === 'PENDING');

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Student</p>
      <h1 className="mt-3 font-display text-4xl">Pending Applications</h1>
      <div className="mt-8 grid gap-4">
        {admissionsQuery.isLoading || enrollmentsQuery.isLoading ? <Skeleton className="h-32" /> : null}
        {admissionsQuery.isError || enrollmentsQuery.isError ? (
          <ErrorState
            title="Pending records could not be loaded"
            description="Admission and enrollment status come only from the academy server."
            onRetry={() => {
              void admissionsQuery.refetch();
              void enrollmentsQuery.refetch();
            }}
          />
        ) : null}
        {pendingAdmissions.length === 0 && pendingEnrollments.length === 0 && !admissionsQuery.isLoading ? (
          <EmptyState title="Nothing pending" description="Open applications and inactive enrollments will appear here." />
        ) : null}
        {pendingAdmissions.map((application) => (
          <article key={application.applicationId} className="rounded-[28px] border border-line bg-charcoal p-5">
            <h2 className="font-display text-2xl">{application.applicationId}</h2>
            <p className="mt-2 text-sm text-muted">{application.status.replaceAll('_', ' ')}</p>
          </article>
        ))}
        {pendingEnrollments.map((enrollment) => (
          <article key={enrollment._id ?? enrollment.id} className="rounded-[28px] border border-line bg-charcoal p-5">
            <h2 className="font-display text-2xl">
              {typeof enrollment.course === 'object' ? enrollment.course?.title : 'Course'}
            </h2>
            <p className="mt-2 text-sm text-muted">Enrollment pending activation</p>
          </article>
        ))}
      </div>
    </div>
  );
}
