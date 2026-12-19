import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { aiLinks } from '@/data/navigation';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { cn } from '@/utils/cn';
import { transitionBase } from '@/utils/motion';

const previews = [
  'Share your interests and receive recommended programs from published academy offerings.',
  'Turn a learning goal into a sequenced path with practice checkpoints.',
  'Ask academy questions and receive answers grounded in approved sources.',
  'Practice interview conversations and review structured feedback.',
  'Check understanding with quizzes designed around a learning topic.',
];

export function AiShowcaseSection() {
  const [active, setActive] = useState(0);
  const reduced = usePrefersReducedMotion();
  const feature = aiLinks[active];

  return (
    <section className="py-20">
      <Container>
        <SectionHeading
          eyebrow="AI learning"
          title="A guided learning technology ecosystem."
          description="Five AI features support discovery, planning, questions, practice, and assessment. Each tool opens its own workspace and reports clearly when the service is unavailable."
        />
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="grid gap-2" role="tablist" aria-label="AI learning features">
            {aiLinks.map((link, index) => (
              <button
                key={link.to}
                type="button"
                role="tab"
                aria-selected={active === index}
                className={cn(
                  'rounded-[22px] border px-4 py-4 text-left transition',
                  active === index ? 'border-lime bg-olive' : 'border-line bg-charcoal hover:border-mint/40'
                )}
                onClick={() => setActive(index)}
              >
                <span className="block font-display text-lg text-warm">{link.label}</span>
                <span className="mt-1 block text-sm text-muted">{link.detail}</span>
              </button>
            ))}
          </div>
          <div className="rounded-[32px] border border-line bg-charcoal p-6 md:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={feature.to}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -8 }}
                transition={transitionBase}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mint">Feature preview</p>
                <h3 className="mt-4 font-display text-3xl">{feature.label}</h3>
                <p className="mt-4 max-w-xl text-muted">{previews[active]}</p>
                <div className="mt-8 rounded-[24px] border border-line bg-olive p-5">
                  <div className="h-3 w-24 rounded-full bg-lime/80" />
                  <div className="mt-4 h-3 w-3/4 rounded-full bg-line" />
                  <div className="mt-3 h-3 w-2/3 rounded-full bg-line" />
                  <div className="mt-6 grid gap-3 md:grid-cols-2">
                    <div className="h-20 rounded-2xl border border-line bg-charcoal" />
                    <div className="h-20 rounded-2xl border border-line bg-charcoal" />
                  </div>
                </div>
                <Link
                  to={feature.to}
                  className="mt-8 inline-flex h-12 items-center rounded-full bg-lime px-6 font-semibold text-matte"
                >
                  Explore feature
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </Container>
    </section>
  );
}
