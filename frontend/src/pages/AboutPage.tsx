import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { PageHero } from '@/components/ui/PageHero';
import { Reveal } from '@/components/ui/Reveal';

export function AboutPage() {
  return (
    <div>
      <PageHero
        eyebrow="About"
        title="Talento Academy"
        description="A technology learning center focused on practical skills, structured study, and a modern student experience."
      />
      <section className="bg-surface py-16 text-ink">
        <Container className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: 'What we focus on',
              copy: 'Technology education that helps students discover a direction, build skills, and prepare for real-world opportunities.',
            },
            {
              title: 'How learning is approached',
              copy: 'The academy experience is organized around programs, workshops, mentors, and guided tools rather than a generic catalogue.',
            },
            {
              title: 'What is still being published',
              copy: 'Official course lists, mentor profiles, contact details, and academy claims will appear only after they are confirmed.',
            },
          ].map((item) => (
            <Reveal key={item.title}>
              <article className="h-full rounded-[28px] border border-black/8 bg-white p-6">
                <h2 className="font-display text-2xl">{item.title}</h2>
                <p className="mt-3 text-stone">{item.copy}</p>
              </article>
            </Reveal>
          ))}
        </Container>
      </section>
      <Container className="py-16">
        <div className="rounded-[32px] border border-line bg-charcoal p-8 md:p-10">
          <h2 className="font-display text-3xl">Explore the academy</h2>
          <p className="mt-3 max-w-2xl text-muted">
            Start with learning programs, review workshops, or join as a student.
          </p>
          <div className="mt-6 flex flex-col gap-3 md:flex-row">
            <Link to="/courses" className="inline-flex h-12 items-center justify-center rounded-full bg-lime px-6 font-semibold text-matte">
              Explore courses
            </Link>
            <Link to="/register" className="inline-flex h-12 items-center justify-center rounded-full border border-line px-6 font-semibold">
              Join Academy
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
