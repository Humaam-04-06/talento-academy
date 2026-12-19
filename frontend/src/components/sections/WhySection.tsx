import { Compass, Layers3, Sparkles, Wrench } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';

const items = [
  {
    icon: Wrench,
    title: 'Practical technology learning',
    copy: 'The academy is oriented around skills students can practice, explain, and apply.',
    className: 'lg:col-span-2',
  },
  {
    icon: Layers3,
    title: 'Structured learning',
    copy: 'Programs, workshops, and guided tools are organized so the next step stays clear.',
    className: '',
  },
  {
    icon: Compass,
    title: 'Industry-relevant direction',
    copy: 'Learning areas are framed around contemporary technology practice, without invented claims.',
    className: '',
  },
  {
    icon: Sparkles,
    title: 'AI-assisted experience',
    copy: 'Course advice, learning paths, academy questions, interviews, and assessments are part of the learning ecosystem.',
    className: 'lg:col-span-2',
  },
];

export function WhySection() {
  return (
    <section className="border-y border-line bg-olive/40 py-20">
      <Container>
        <SectionHeading
          eyebrow="Why Talento"
          title="Built for serious, practical learning."
          description="The experience is designed to feel like a technology institute: focused, modern, and useful."
        />
        <div className="grid gap-5 lg:grid-cols-3">
          {items.map((item, index) => (
            <Reveal key={item.title} delay={index * 0.05} className={item.className}>
              <article className="h-full rounded-[28px] border border-line bg-charcoal p-7">
                <item.icon className="h-6 w-6 text-lime" aria-hidden="true" />
                <h3 className="mt-6 font-display text-2xl">{item.title}</h3>
                <p className="mt-3 text-muted">{item.copy}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
