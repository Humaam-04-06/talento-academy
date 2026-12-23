import { Container } from '@/components/ui/Container';
import { TinctureButton } from '@/components/ui/TinctureButton';

export function FinalCtaSection() {
  return (
    <section className="bg-surface py-20 text-ink">
      <Container>
        <div className="overflow-hidden rounded-[36px] bg-matte px-6 py-14 text-warm md:px-12">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Join the academy</p>
          <h2 className="mt-4 max-w-3xl font-display text-4xl leading-tight md:text-6xl">
            Your Next Chapter in Technology Starts Here.
          </h2>
          <p className="mt-5 max-w-2xl text-lg text-muted">
            Explore technology education and take the next step toward developing valuable skills.
          </p>
          <div className="mt-8 flex items-center">
            <TinctureButton label="Register" to="/register" size="lg" renderer="css" />
          </div>
        </div>
      </Container>
    </section>
  );
}
