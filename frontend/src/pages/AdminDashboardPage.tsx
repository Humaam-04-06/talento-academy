import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { PageHero } from '@/components/ui/PageHero';
import { useAuth } from '@/features/authentication/AuthProvider';

export function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <div>
      <PageHero
        eyebrow="Admin"
        title="Admin dashboard"
        description="Content management and inquiry review will connect here after the protected admin APIs are available."
      />
      <Container className="py-12 md:py-16">
        <div className="rounded-[28px] border border-line bg-charcoal p-6">
          <p className="text-muted">
            {user?.role === 'admin'
              ? `Signed in as ${user.name}.`
              : 'This route remains available, and admin authorization will be enforced when the backend admin APIs are connected.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/courses" className="text-lime">
              Review course catalogue
            </Link>
            <Link to="/inquiry" className="text-lime">
              Open inquiry form
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
