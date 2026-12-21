import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { PageHero } from '@/components/ui/PageHero';
import { aiLinks } from '@/data/navigation';

export function AiLearningPage() {
  return (
    <div>
      <PageHero
        eyebrow="AI Learning"
        title="Guided tools for the learning journey"
        description="Course Advisor is available here. Student assistants, quizzes, and mock interviews live in the student dashboard. Public questions can be asked from the academy chat widget."
      />
      <Container className="grid gap-5 py-12 md:grid-cols-2 md:py-16">
        {aiLinks.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="rounded-[28px] border border-line bg-charcoal p-6 transition hover:-translate-y-1 hover:border-lime/40"
          >
            <h2 className="font-display text-2xl">{link.label}</h2>
            <p className="mt-3 text-muted">{link.detail}</p>
          </Link>
        ))}
      </Container>
    </div>
  );
}
