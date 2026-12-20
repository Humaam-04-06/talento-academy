import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/features/authentication/AuthProvider';

export function TeacherDashboardPage() {
  const { user } = useAuth();

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Teacher</p>
      <h1 className="mt-3 font-display text-4xl">Welcome{user ? `, ${user.name}` : ''}</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Teachers will see only assigned courses and batches. Assignment data will appear after the teacher assignment APIs are available.
      </p>
      <div className="mt-8">
        <EmptyState
          title="No assigned teaching work yet"
          description="This shell does not invent courses, batches, or student lists."
        />
      </div>
    </div>
  );
}
