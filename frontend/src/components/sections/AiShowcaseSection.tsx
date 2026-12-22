import { AnimatePresence, motion } from 'framer-motion';
import { Compass, MessageCircleQuestion, MessagesSquare, ClipboardCheck, BookOpenCheck, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AutoAdvanceProgress } from '@/components/ui/AutoAdvanceProgress';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { useAutoAdvance } from '@/hooks/useAutoAdvance';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { cn } from '@/utils/cn';
import { transitionBase } from '@/utils/motion';

interface FeaturePreview {
  to: string;
  label: string;
  detail: string;
  icon: LucideIcon;
  eyebrow: string;
  summary: string;
  points: string[];
  prompt: string;
  resultTitle: string;
}

const featurePreviews: FeaturePreview[] = [
  {
    to: '/ai/course-advisor',
    label: 'Course Advisor',
    detail: 'Chat through course matches and a structured learning path',
    icon: Compass,
    eyebrow: 'Course matching',
    summary: 'Ask about a goal, compare published programs, and receive a learning path with explanations and diagrams.',
    points: ['Conversation history stays available', 'Learning path lives inside the advisor', 'Uses published academy courses only'],
    prompt: 'I want a beginner path into web development with 6 hours a week.',
    resultTitle: 'Advisor conversation',
  },
  {
    to: '/login',
    label: 'Academy Assistant',
    detail: 'Student questions after login',
    icon: MessagesSquare,
    eyebrow: 'Student support',
    summary: 'Signed-in students use Academy Assistant from their dashboard, not from the public website.',
    points: ['Requires student login', 'Available on the student dashboard', 'Uses authorized academy context'],
    prompt: 'How does registration and admission approval work?',
    resultTitle: 'Student dashboard tool',
  },
  {
    to: '/',
    label: 'Public FAQ chat',
    detail: 'Ask visitors questions from the website widget',
    icon: MessageCircleQuestion,
    eyebrow: 'Visitor answers',
    summary: 'The public FAQ page is replaced by a chat widget in the bottom-right corner of the website.',
    points: ['Open without login', 'Public courses, workshops, and mentors', 'Chat history stays in the widget'],
    prompt: 'How do I apply for a published course?',
    resultTitle: 'Website chat widget',
  },
  {
    to: '/login',
    label: 'Mock Interview',
    detail: 'Practice interviews from the student dashboard',
    icon: BookOpenCheck,
    eyebrow: 'Interview practice',
    summary: 'Students start mock interviews from their dashboard and review structured feedback.',
    points: ['Student dashboard only', 'Role or topic based prompts', 'Feedback after answers'],
    prompt: 'I want to practice a junior web developer interview.',
    resultTitle: 'Student dashboard tool',
  },
  {
    to: '/login',
    label: 'Quiz & Assessment',
    detail: 'Students take quizzes; teachers add them',
    icon: ClipboardCheck,
    eyebrow: 'Knowledge check',
    summary: 'Teachers add quizzes from the teacher dashboard. Students take published quizzes from the student dashboard.',
    points: ['Teacher dashboard for adding quizzes', 'Student dashboard for taking quizzes', 'Practice assessments stay with students'],
    prompt: 'Open the student dashboard to take a published quiz.',
    resultTitle: 'Dashboard tools',
  },
];

export function AiShowcaseSection() {
  const reduced = usePrefersReducedMotion();
  const { index: active, progress, setIndex: setActive } = useAutoAdvance(featurePreviews.length, reduced);
  const feature = featurePreviews[active];
  const Icon = feature.icon;

  return (
    <section className="py-20">
      <Container>
        <SectionHeading
          eyebrow="AI learning"
          title="A guided learning technology ecosystem."
          description="Course Advisor is the public planning chat. Student tools live on the student dashboard, and public questions are answered from the academy chat widget."
        />
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="grid gap-2" role="tablist" aria-label="AI learning features">
            {featurePreviews.map((item, index) => (
              <button
                key={item.label}
                type="button"
                role="tab"
                aria-selected={active === index}
                className={cn(
                  'rounded-[22px] border px-4 py-4 text-left transition',
                  active === index ? 'border-lime bg-olive' : 'border-line bg-charcoal hover:border-mint/40'
                )}
                onClick={() => setActive(index)}
              >
                <span className="block font-display text-lg text-warm">{item.label}</span>
                <span className="mt-1 block text-sm text-muted">{item.detail}</span>
              </button>
            ))}
          </div>
          <div className="relative overflow-hidden rounded-[32px] border border-line bg-charcoal p-6 md:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={feature.label}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -8 }}
                transition={transitionBase}
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime text-matte">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mint">{feature.eyebrow}</p>
                    <h3 className="font-display text-3xl">{feature.label}</h3>
                  </div>
                </div>
                <p className="mt-4 max-w-xl text-muted">{feature.summary}</p>
                <ul className="mt-5 grid gap-2 text-sm text-warm">
                  {feature.points.map((point) => (
                    <li key={point} className="rounded-2xl border border-line bg-olive/70 px-4 py-3">
                      {point}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 rounded-[24px] border border-line bg-olive p-5">
                  <p className="text-xs uppercase tracking-[0.16em] text-mint">Sample prompt</p>
                  <p className="mt-2 text-sm text-warm">{feature.prompt}</p>
                  <p className="mt-5 text-xs uppercase tracking-[0.16em] text-mint">{feature.resultTitle}</p>
                </div>
                <Link
                  to={feature.to}
                  className="mt-8 inline-flex h-12 items-center rounded-full bg-lime px-6 font-semibold text-matte"
                >
                  Explore feature
                </Link>
              </motion.div>
            </AnimatePresence>
            <AutoAdvanceProgress progress={progress} reduced={reduced} />
          </div>
        </div>
      </Container>
    </section>
  );
}
