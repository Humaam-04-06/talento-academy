import { useQuery } from '@tanstack/react-query';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchMyAdmissions } from '@/services/admissionApi';

export function AdmissionStatusPage() {
  const { token } = useAuth();
  const admissionQuery = useQuery({
    queryKey: ['admission-me'],
    queryFn: () => fetchMyAdmissions(token),
  });
  const application = admissionQuery.data?.[0];

  if (admissionQuery.isLoading) {
    return <Skeleton className="h-48" />;
  }

  if (admissionQuery.isError) {
    return (
      <ErrorState
        title="Admission status unavailable"
        description="The admissions API did not return your application. No status is invented while the service is unavailable."
        onRetry={() => {
          void admissionQuery.refetch();
        }}
      />
    );
  }

  if (!application?.applicationId) {
    return (
      <EmptyState
        title="No application found"
        description="Submit an admission application from Register if you have not applied yet."
      />
    );
  }

  return (
    <div className="rounded-[28px] border border-line bg-charcoal p-6">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Admission</p>
      <h1 className="mt-3 font-display text-4xl">{application.applicationId}</h1>
      <p className="mt-3 text-muted">Status: {application.status.replaceAll('_', ' ')}</p>
      <p className="mt-2 text-sm text-muted">
        Submitted: {application.createdAt ? new Date(application.createdAt).toLocaleString() : 'Not available'}
      </p>
      {application.reviewNotes ? <p className="mt-3 text-sm text-muted">Review notes: {application.reviewNotes}</p> : null}
    </div>
  );
}
