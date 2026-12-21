import { AnimatePresence, motion } from 'framer-motion';
import {
  ClipboardCheck,
  Compass,
  GraduationCap,
  MessageSquareText,
  Mic,
  MonitorPlay,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

interface ShowcaseSlide {
  eyebrow: string;
  title: string;
  detail: string;
  points: string[];
  icon: LucideIcon;
}

const slides: ShowcaseSlide[] = [
  {
    eyebrow: 'Student workspace',
    title: 'Continue courses with a clear learning path.',
    detail: 'Sign in to open enrolled courses, track progress, and pick up lessons from your student dashboard.',
    points: ['My courses and progress', 'Admission and enrollment status', 'Personal student profile'],
    icon: GraduationCap,
  },
  {
    eyebrow: 'Course Advisor',
    title: 'Match a course, then follow the next steps.',
    detail: 'Course Advisor chats through your goal, recommends published courses, and builds a structured learning path.',
    points: ['Goal-based course matches', 'Learning path inside the chat', 'Saved conversation history'],
    icon: Compass,
  },
  {
    eyebrow: 'Academy Assistant',
    title: 'Ask about your own academy records.',
    detail: 'The Academy Assistant helps signed-in students with courses, admissions, and authorized learning context.',
    points: ['Available after student login', 'Grounded academy answers', 'Private student workspace'],
    icon: MessageSquareText,
  },
  {
    eyebrow: 'Quiz and assessment',
    title: 'Practice, submit, and review results.',
    detail: 'Teachers publish quizzes. Students take assessments from the dashboard and review structured results.',
    points: ['Teacher quiz creation', 'Student quiz attempts', 'Result review'],
    icon: ClipboardCheck,
  },
  {
    eyebrow: 'Mock interview',
    title: 'Prepare with guided interview practice.',
    detail: 'Students can answer mock interview questions and review feedback and scores before a real conversation.',
    points: ['Interview question practice', 'Structured feedback', 'Attempt history'],
    icon: Mic,
  },
  {
    eyebrow: 'Teacher studio',
    title: 'Teach, grade, and guide each batch.',
    detail: 'Teachers manage courses, assignments, quizzes, and student submissions from one teaching workspace.',
    points: ['Batches and students', 'Assignments and grading', 'Quiz publishing'],
    icon: MonitorPlay,
  },
];

const ROTATE_MS = 5200;

export function AuthShowcase({ compact = false }: { compact?: boolean }) {
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slide = slides[index];
  const Icon = slide.icon;

  useEffect(() => {
    if (reduced || paused) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [paused, reduced]);

  return (
    <div
      className={compact ? 'lg:hidden' : 'hidden lg:block'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className={compact ? 'min-h-[92px]' : 'min-h-[430px]'}>
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.eyebrow}
            initial={reduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -14 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center gap-3">
              <motion.span
                initial={reduced ? false : { scale: 0.86, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-lime/20 bg-lime/10 text-lime"
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </motion.span>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-lime">{slide.eyebrow}</p>
            </div>

            {compact ? (
              <p className="mt-3 font-display text-2xl leading-tight">{slide.title}</p>
            ) : (
              <>
                <h1 className="mt-5 max-w-xl font-display text-5xl leading-[0.94] xl:text-6xl">{slide.title}</h1>
                <p className="mt-5 max-w-md text-lg leading-8 text-muted">{slide.detail}</p>
                <ul className="mt-8 grid gap-3">
                  {slide.points.map((point, pointIndex) => (
                    <motion.li
                      key={point}
                      initial={reduced ? false : { opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.08 * pointIndex, duration: 0.35 }}
                      className="flex items-center gap-3 text-sm text-warm"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-lime" />
                      {point}
                    </motion.li>
                  ))}
                </ul>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className={compact ? 'mt-5 flex items-center gap-2' : 'mt-10 flex items-center gap-2'}>
        {slides.map((item, slideIndex) => {
          const active = slideIndex === index;
          return (
            <button
              key={item.eyebrow}
              type="button"
              aria-label={`Show ${item.eyebrow}`}
              aria-current={active ? 'true' : undefined}
              onClick={() => setIndex(slideIndex)}
              className="group relative h-1.5 overflow-hidden rounded-full bg-white/10"
              style={{ width: active ? 42 : 16 }}
            >
              {active ? (
                <motion.span
                  key={`${item.eyebrow}-${paused}-${reduced}`}
                  className="absolute inset-y-0 left-0 bg-lime"
                  initial={{ width: reduced || paused ? '100%' : '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: reduced || paused ? 0 : ROTATE_MS / 1000, ease: 'linear' }}
                />
              ) : (
                <span className="absolute inset-0 bg-white/20 transition group-hover:bg-white/40" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
