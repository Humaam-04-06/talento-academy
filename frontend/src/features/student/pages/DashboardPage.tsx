import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/features/authentication/AuthProvider';

export function StudentDashboardPage() {
  const { user } = useAuth();

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Student</p>
      <h1 className="mt-3 font-display text-4xl">Welcome{user ? `, ${user.name}` : ''}</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Your student dashboard shows admission status, active courses, and learning tools after those records are available from the academy server.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <EmptyState
          title="Admission status"
          description="Application status will appear here after an admission application is submitted and the admissions API is available."
          action={
            <Link to="/student/admission" className="text-lime">
              Open admission status
            </Link>
          }
        />
        <EmptyState
          title="Active courses"
          description="Course and batch access appears only after enrollment is activated. Registration alone does not grant course access."
        />
      </div>
    </div>
  );
}
