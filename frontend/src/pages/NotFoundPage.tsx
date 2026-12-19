import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';

export function NotFoundPage() {
  return (
    <Container className="py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">404</p>
      <h1 className="mt-4 font-display text-5xl">Page not found</h1>
      <p className="mt-4 text-muted">The page you requested is not part of the academy site.</p>
      <Link
        to="/"
        className="mt-8 inline-flex h-12 items-center rounded-full bg-lime px-6 font-semibold text-matte"
      >
        Back home
      </Link>
    </Container>
  );
}
