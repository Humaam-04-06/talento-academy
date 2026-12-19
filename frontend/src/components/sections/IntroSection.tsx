import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';

export function IntroSection() {
  return (
    <section className="bg-surface text-ink">
      <Container className="grid gap-12 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <Reveal>
          <SectionHeading
            tone="light"
            eyebrow="The academy"
            title="A modern place to learn technology with clarity."
            description="Talento Academy is built for students who want practical technology education, a structured learning approach, and room to develop skills they can use."
          />
        </Reveal>
        <div className="grid gap-4">
          {[
            {
              title: 'Technology education',
              copy: 'The academy focuses on technology learning rather than a generic classroom catalogue.',
            },
            {
              title: 'Practical approach',
              copy: 'Learning is organized around skills, practice, and the next useful step.',
            },
            {
              title: 'Guided growth',
              copy: 'Students can explore programs, workshops, mentors, and AI learning tools as those experiences become available.',
            },
          ].map((item, index) => (
            <Reveal key={item.title} delay={index * 0.06}>
              <article className="rounded-[28px] border border-black/8 bg-white p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone">0{index + 1}</p>
                <h3 className="mt-3 font-display text-2xl">{item.title}</h3>
                <p className="mt-2 text-stone">{item.copy}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
