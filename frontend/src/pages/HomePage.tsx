import { motion } from 'framer-motion';
import {
  BookOpen,
  Compass,
  MessageSquare,
  Route,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AiFeatureCard } from '@/components/ui/AiFeatureCard';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { CourseCard } from '@/components/ui/CourseCard';
import { FeatureCard } from '@/components/ui/FeatureCard';
import { MentorCard } from '@/components/ui/MentorCard';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { WorkshopCard } from '@/components/ui/WorkshopCard';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { fadeUp, stagger, transitionSlow } from '@/utils/motion';

export function HomePage() {
  const reduced = usePrefersReducedMotion();

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(circle_at_top,_rgba(200,255,0,0.12),_transparent_55%)]" />
      <Container className="relative py-16 md:py-24">
        <motion.section
          initial={reduced ? false : 'hidden'}
          animate="show"
          variants={stagger}
        >
          <motion.div variants={fadeUp} transition={transitionSlow}>
            <Badge>Premium technology academy</Badge>
            <h1 className="mt-6 max-w-4xl font-display text-5xl leading-[0.95] tracking-tight md:text-7xl">
              Learn with clarity. Build with intent.
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-muted">
              Talento Academy helps students discover courses, workshops, and mentors through a
              focused, modern learning experience.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/courses"
                className="inline-flex h-12 items-center justify-center rounded-full bg-lime px-6 font-semibold text-matte"
              >
                Explore Courses
              </Link>
              <Link
                to="/ai/course-advisor"
                className="inline-flex h-12 items-center justify-center rounded-full border border-line px-6 font-semibold text-warm"
              >
                Open Course Advisor
              </Link>
            </div>
          </motion.div>
        </motion.section>

        <section className="mt-20">
          <SectionHeading
            eyebrow="Foundation"
            title="A quieter, sharper academy interface"
            description="December 18–19 establishes the visual system, navigation, and reusable components."
          />
          <div className="grid gap-5 md:grid-cols-3">
            <FeatureCard
              icon={Compass}
              title="Discover"
              description="Browse published offerings through a clear catalogue structure."
            />
            <FeatureCard
              icon={Sparkles}
              title="Get guidance"
              description="AI screens will connect later to approved academy knowledge."
            />
            <FeatureCard
              icon={BookOpen}
              title="Take action"
              description="Registration and inquiry flows are prepared for backend APIs."
            />
          </div>
        </section>

        <section className="mt-20">
          <SectionHeading
            eyebrow="Sample content"
            title="Card system preview"
            description="These cards demonstrate layout only. They are not official academy listings."
          />
          <div className="grid gap-5 md:grid-cols-3">
            <CourseCard
              sample
              title="Sample course title"
              category="Development"
              level="Beginner"
              duration="Duration pending"
            />
            <WorkshopCard
              sample
              title="Sample workshop title"
              format="Online"
              schedule="Schedule pending approval"
            />
            <MentorCard
              sample
              name="Sample mentor"
              expertise="Expertise pending approval"
              availability="Availability pending"
            />
          </div>
        </section>

        <section className="mt-20">
          <SectionHeading
            eyebrow="AI"
            title="Five guided learning tools"
            description="Each AI route is available as a placeholder until feature implementation."
          />
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <AiFeatureCard
              icon={Compass}
              title="Course Advisor"
              description="Personalized recommendations from published offerings."
              to="/ai/course-advisor"
            />
            <AiFeatureCard
              icon={Route}
              title="Learning Path"
              description="A structured roadmap toward a stated goal."
              to="/ai/learning-path"
            />
            <AiFeatureCard
              icon={MessageSquare}
              title="Academy Assistant"
              description="Answers grounded in approved academy sources."
              to="/ai/academy-assistant"
            />
          </div>
        </section>
      </Container>
    </div>
  );
}
