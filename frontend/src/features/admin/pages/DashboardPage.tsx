import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/features/authentication/AuthProvider';

export function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Admin</p>
      <h1 className="mt-3 font-display text-4xl">Academy operations</h1>
      <p className="mt-3 max-w-2xl text-muted">
        {user ? `Signed in as ${user.name}. ` : ''}
        Counts and queues will use live database records only. No operational figures are invented on this screen.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <EmptyState
          title="Admissions queue"
          description="Pending applications will appear after the admin admissions API is available."
          action={
            <Link to="/admin/admissions" className="text-lime">
              Open admissions
            </Link>
          }
        />
        <EmptyState
          title="Curriculum"
          description="Admin-defined modules, topics, and lessons are edited in the curriculum editor."
          action={
            <Link to="/admin/courses/curriculum" className="text-lime">
              Open curriculum editor
            </Link>
          }
        />
      </div>
    </div>
  );
}
