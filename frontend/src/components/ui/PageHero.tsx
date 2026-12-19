import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { fadeUp, transitionSlow } from '@/utils/motion';

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}

export function PageHero({ eyebrow, title, description, action }: PageHeroProps) {
  const reduced = usePrefersReducedMotion();

  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_top,_rgba(200,255,0,0.14),_transparent_58%)]" />
      <Container className="relative py-16 md:py-20">
        <motion.div
          initial={reduced ? false : 'hidden'}
          animate="show"
          variants={fadeUp}
          transition={transitionSlow}
          className="max-w-3xl"
        >
          <Badge>{eyebrow}</Badge>
          <h1 className="mt-5 font-display text-4xl leading-[0.95] tracking-tight md:text-6xl">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-muted">{description}</p>
          {action ? <div className="mt-8">{action}</div> : null}
        </motion.div>
      </Container>
    </section>
  );
}
