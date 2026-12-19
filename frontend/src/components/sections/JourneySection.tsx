import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';

const steps = [
  { id: '01', title: 'Discover your interests', copy: 'Start with the technology areas that feel useful and motivating.' },
  { id: '02', title: 'Explore learning programs', copy: 'Review courses and workshops as published academy offerings become available.' },
  { id: '03', title: 'Develop practical skills', copy: 'Move from concepts into practice, projects, and applied understanding.' },
  { id: '04', title: 'Practice and assess', copy: 'Use interviews, quizzes, and feedback to see what is solid and what needs work.' },
  { id: '05', title: 'Continue improving', copy: 'Return to the next skill, workshop, or guided path with a clearer direction.' },
];

export function JourneySection() {
  return (
    <section className="border-y border-line bg-charcoal py-20">
      <Container>
        <SectionHeading
          eyebrow="Learning journey"
          title="A clear path from curiosity to progress."
        />
        <div className="grid gap-4">
          {steps.map((step, index) => (
            <Reveal key={step.id} delay={index * 0.04}>
              <article className="grid gap-4 rounded-[28px] border border-line bg-matte p-6 md:grid-cols-[120px_1fr] md:items-center">
                <p className="font-display text-3xl text-lime">{step.id}</p>
                <div>
                  <h3 className="font-display text-2xl">{step.title}</h3>
                  <p className="mt-2 text-muted">{step.copy}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
