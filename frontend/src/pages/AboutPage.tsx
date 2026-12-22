import { AnimatePresence, motion } from 'framer-motion';
import {
  BadgeDollarSign,
  BookOpen,
  MonitorPlay,
  Radio,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AutoAdvanceProgress } from '@/components/ui/AutoAdvanceProgress';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { useAutoAdvance } from '@/hooks/useAutoAdvance';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { fadeUp, transitionSlow } from '@/utils/motion';

const offerings: Array<{
  id: string;
  label: string;
  title: string;
  copy: string;
  points: string[];
  icon: LucideIcon;
}> = [
  {
    id: 'courses',
    label: 'Courses',
    title: 'Practical courses at a lower budget',
    copy: 'Talento Academy is an online education platform. Courses that are usually expensive in the market are taught here in a more affordable format, so students can still learn the skill without a high fee.',
    points: ['Structured online lessons', 'Budget-friendly course access', 'Practice after each topic'],
    icon: BookOpen,
  },
  {
    id: 'workshops',
    label: 'Workshops',
    title: 'Short workshops for focused skills',
    copy: 'Workshops are used when a student wants one skill, one tool, or one project in a shorter session. The format stays practical and easier to join than a long paid program.',
    points: ['Skill-focused sessions', 'Hands-on practice', 'Useful for beginners and active learners'],
    icon: MonitorPlay,
  },
  {
    id: 'webinars',
    label: 'Webinars',
    title: 'Live webinars for wider access',
    copy: 'Webinars let more students join a live explanation, ask questions, and understand a topic before they commit to a full course.',
    points: ['Live online sessions', 'Topic overviews and Q&A', 'Open learning before enrollment'],
    icon: Radio,
  },
  {
    id: 'competitions',
    label: 'Competitions',
    title: 'Competitions across different categories',
    copy: 'Students can take part in competitions in different categories. These events give learners a reason to practice, present work, and compare progress with peers.',
    points: ['Category-based challenges', 'Practice under a deadline', 'Recognition for student work'],
    icon: Trophy,
  },
];

const competitionCategories = [
  {
    id: 'tech',
    title: 'Technology',
    copy: 'Coding, tools, and project challenges for students building technical skills.',
    focus: 'Students solve a practical technology task and show a working result.',
    points: [
      'Build a small page, script, or tool',
      'Use the skills from courses and workshops',
      'Explain how the solution works',
    ],
    audience: 'Best for students learning web, programming, or digital tools.',
  },
  {
    id: 'design',
    title: 'Design',
    copy: 'Visual, product, and creative challenges where students present a finished idea.',
    focus: 'Students turn a brief into a clear visual or product concept.',
    points: [
      'Create a layout, poster, or interface idea',
      'Show hierarchy, color, and usability choices',
      'Present the finished work to others',
    ],
    audience: 'Best for students practicing creative and product design skills.',
  },
  {
    id: 'communication',
    title: 'Communication',
    copy: 'Speaking, writing, and presentation challenges for students who want a stronger voice.',
    focus: 'Students practice explaining an idea clearly in speech or writing.',
    points: [
      'Prepare a short talk, pitch, or written response',
      'Organize the message for a real audience',
      'Receive feedback on clarity and confidence',
    ],
    audience: 'Best for students who want stronger speaking and presentation skills.',
  },
  {
    id: 'problem',
    title: 'Problem solving',
    copy: 'Timed tasks that ask students to think clearly, plan, and finish a working answer.',
    focus: 'Students work through a timed challenge and submit a complete answer.',
    points: [
      'Read the task and plan the steps',
      'Finish a solution within the given time',
      'Review what worked and what to improve',
    ],
    audience: 'Best for students who want practice under a deadline.',
  },
];

const journey = [
  {
    step: '01',
    title: 'Choose an affordable path',
    copy: 'Start with a course, workshop, webinar, or competition that matches the skill you want to learn.',
  },
  {
    step: '02',
    title: 'Learn online with structure',
    copy: 'Follow the session, practice the work, and use the academy dashboard for courses and assessments.',
  },
  {
    step: '03',
    title: 'Show what you can do',
    copy: 'Quizzes, workshops, and category competitions help students turn lessons into visible progress.',
  },
];

export function AboutPage() {
  const reduced = usePrefersReducedMotion();
  const offeringAdvance = useAutoAdvance(offerings.length, reduced, 4600);
  const categoryAdvance = useAutoAdvance(competitionCategories.length, reduced, 4800);
  const offering = offerings[offeringAdvance.index] ?? offerings[0];
  const category = competitionCategories[categoryAdvance.index] ?? competitionCategories[0];
  const OfferingIcon = offering.icon;

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-50" />
        <div className="login-orb pointer-events-none absolute -left-16 top-10 h-56 w-56 rounded-full bg-lime/15 blur-3xl" />
        <div className="login-orb pointer-events-none absolute right-0 top-24 h-64 w-64 rounded-full bg-mint/10 blur-3xl" />
        <Container className="relative grid gap-10 py-16 md:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <motion.div initial={reduced ? false : 'hidden'} animate="show" variants={fadeUp} transition={transitionSlow}>
            <Badge>About</Badge>
            <h1 className="mt-5 max-w-3xl font-display text-4xl leading-[0.95] tracking-tight md:text-6xl">
              Online learning that keeps strong courses within reach.
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted">
              Talento Academy is an online educational platform. Courses that are normally costly are offered here on a
              lower budget, along with workshops, webinars, and competitions in different categories.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/courses" className="inline-flex h-12 items-center justify-center rounded-full bg-lime px-6 font-semibold text-matte">
                Explore courses
              </Link>
              <Link to="/contact" className="inline-flex h-12 items-center justify-center rounded-full border border-line px-6 font-semibold">
                Talk to the academy
              </Link>
            </div>
          </motion.div>
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transitionSlow, delay: 0.12 }}
            className="grid gap-3"
          >
            {[
              { icon: BadgeDollarSign, label: 'Lower-budget courses', value: 'Market-cost skills, taught more affordably' },
              { icon: Users, label: 'Live formats', value: 'Workshops and webinars for guided practice' },
              { icon: Trophy, label: 'Student competitions', value: 'Challenges across different categories' },
            ].map((item) => (
              <div key={item.label} className="rounded-[24px] border border-line bg-charcoal/80 p-5 backdrop-blur">
                <item.icon className="h-5 w-5 text-lime" />
                <p className="mt-3 font-display text-xl">{item.label}</p>
                <p className="mt-1 text-sm text-muted">{item.value}</p>
              </div>
            ))}
          </motion.div>
        </Container>
      </section>

      <section className="bg-surface py-16 text-ink md:py-20">
        <Container>
          <Reveal>
            <SectionHeading
              tone="light"
              eyebrow="Why this academy exists"
              title="Good education should not stay expensive."
              description="The academy focuses on online teaching so more students can join a course, a workshop, or a live session without paying the usual high price of similar programs."
            />
          </Reveal>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                title: 'Online first',
                copy: 'Learning happens through an online platform, so students can join from anywhere and continue from the student dashboard.',
              },
              {
                title: 'Affordable course access',
                copy: 'The academy takes courses that are often costly and offers them in a lower-budget format while keeping the learning practical.',
              },
              {
                title: 'More than one way to learn',
                copy: 'Students can study through courses, shorter workshops, webinars, and competitions instead of a single classroom model.',
              },
            ].map((item, index) => (
              <Reveal key={item.title} delay={index * 0.06}>
                <article className="h-full rounded-[28px] border border-black/8 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(16,17,15,0.08)]">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone">0{index + 1}</p>
                  <h2 className="mt-3 font-display text-2xl">{item.title}</h2>
                  <p className="mt-3 text-stone">{item.copy}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-16 md:py-20">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="What students can join"
              title="Courses, workshops, webinars, and competitions."
              description="Select a format to see how the academy uses it. Each option is part of the same online learning platform."
            />
          </Reveal>
          <div>
          <div className="flex flex-wrap gap-2">
            {offerings.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => offeringAdvance.setIndex(index)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  offeringAdvance.index === index ? 'bg-lime text-matte' : 'border border-line text-muted hover:border-lime hover:text-lime'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="relative mt-6 overflow-hidden rounded-[32px] border border-line bg-charcoal p-6 md:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={offering.id}
                initial={reduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -12 }}
                transition={transitionSlow}
                className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center"
              >
                <div>
                  <OfferingIcon className="h-8 w-8 text-lime" />
                  <h2 className="mt-4 font-display text-3xl md:text-4xl">{offering.title}</h2>
                  <p className="mt-4 text-muted">{offering.copy}</p>
                </div>
                <div className="grid gap-3">
                  {offering.points.map((point, index) => (
                    <div key={point} className="flex items-center gap-4 rounded-2xl border border-line bg-matte/40 px-4 py-4">
                      <span className="font-display text-lime">0{index + 1}</span>
                      <p>{point}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
            <AutoAdvanceProgress progress={offeringAdvance.progress} reduced={reduced} />
          </div>
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-olive/40 py-16 md:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <SectionHeading
              eyebrow="Competitions"
              title="Different categories, one place to compete."
              description="The academy runs competitions in different categories so students can practice a skill, submit work, and see how they stand."
            />
            <div className="grid gap-2" role="tablist" aria-label="Competition categories">
              {competitionCategories.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={categoryAdvance.index === index}
                  onClick={() => categoryAdvance.setIndex(index)}
                  className={`rounded-2xl border px-4 py-4 text-left transition ${
                    categoryAdvance.index === index ? 'border-lime bg-charcoal' : 'border-line bg-charcoal/40 hover:border-mint/40'
                  }`}
                >
                  <p className="font-semibold">{item.title}</p>
                  <p className="mt-1 text-sm text-muted">{item.copy}</p>
                </button>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="relative overflow-hidden rounded-[32px] border border-line bg-charcoal p-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={category.id}
                  initial={reduced ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -12 }}
                  transition={transitionSlow}
                >
                  <Badge tone="mint">Selected category</Badge>
                  <h3 className="mt-5 font-display text-4xl">{category.title}</h3>
                  <p className="mt-4 max-w-xl text-lg text-muted">{category.copy}</p>
                  <p className="mt-5 text-warm">{category.focus}</p>
                  <div className="mt-6 grid gap-3">
                    {category.points.map((point, index) => (
                      <div key={point} className="flex items-start gap-4 rounded-2xl border border-line bg-matte/40 px-4 py-4">
                        <span className="font-display text-lime">0{index + 1}</span>
                        <p>{point}</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-6 text-sm text-muted">{category.audience}</p>
                  <p className="mt-3 text-sm text-muted">
                    Competition details, schedules, and entry rules are shared when a category event is opened for students.
                  </p>
                </motion.div>
              </AnimatePresence>
              <AutoAdvanceProgress progress={categoryAdvance.progress} reduced={reduced} />
            </div>
          </Reveal>
        </Container>
      </section>

      <section className="bg-surface py-16 text-ink md:py-20">
        <Container>
          <Reveal>
            <SectionHeading
              tone="light"
              eyebrow="How learning moves"
              title="From an affordable start to visible progress."
            />
          </Reveal>
          <div className="grid gap-4 md:grid-cols-3">
            {journey.map((item, index) => (
              <Reveal key={item.step} delay={index * 0.06}>
                <article className="h-full rounded-[28px] border border-black/8 bg-white p-6">
                  <p className="font-display text-3xl text-ink">{item.step}</p>
                  <h2 className="mt-4 font-display text-2xl">{item.title}</h2>
                  <p className="mt-3 text-stone">{item.copy}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <Container className="py-16 md:py-20">
        <Reveal>
          <div className="rounded-[32px] border border-line bg-charcoal p-8 md:flex md:items-end md:justify-between md:p-10">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl md:text-4xl">Join the academy online.</h2>
              <p className="mt-3 text-muted">
                Explore courses, check workshops, or send a message if you want help choosing a lower-budget path.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-3 md:mt-0 md:flex-row">
              <Link to="/register" className="inline-flex h-12 items-center justify-center rounded-full bg-lime px-6 font-semibold text-matte">
                Register
              </Link>
              <Link to="/workshops" className="inline-flex h-12 items-center justify-center rounded-full border border-line px-6 font-semibold">
                View workshops
              </Link>
            </div>
          </div>
        </Reveal>
      </Container>
    </div>
  );
}
