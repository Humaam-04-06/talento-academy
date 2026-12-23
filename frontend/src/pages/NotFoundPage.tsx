import { Container } from '@/components/ui/Container';
import { TinctureButton } from '@/components/ui/TinctureButton';

export function NotFoundPage() {
  return (
    <Container className="py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">404</p>
      <h1 className="mt-4 font-display text-5xl">Page not found</h1>
      <p className="mt-4 text-muted">The page you requested is not part of the academy site.</p>
      <div className="mt-8 flex justify-center">
        <TinctureButton label="Back home" to="/" size="lg" width={1040} />
      </div>
    </Container>
  );
}
