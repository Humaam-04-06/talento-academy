import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { fadeUp, stagger, transitionSlow } from '@/utils/motion';

export function HeroSection() {
  const reduced = usePrefersReducedMotion();

  return (
    <section className="relative flex min-h-[calc(100svh-84px)] items-center overflow-hidden border-b border-line">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-70" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(circle_at_20%_0%,_rgba(200,255,0,0.16),_transparent_46%)]" />
      <Container className="relative grid w-full items-center gap-10 py-10 md:gap-12 md:py-12 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
        <motion.div initial={reduced ? false : 'hidden'} animate="show" variants={stagger}>
          <motion.div variants={fadeUp} transition={transitionSlow}>
            <Badge>Technology learning center</Badge>
          </motion.div>
          <motion.h1
            variants={fadeUp}
            transition={transitionSlow}
            className="mt-6 max-w-3xl font-display text-5xl leading-[0.92] tracking-tight md:text-7xl"
          >
            Build Skills. Create Impact. Shape Your Future.
          </motion.h1>
          <motion.p variants={fadeUp} transition={transitionSlow} className="mt-6 max-w-xl text-lg text-muted">
            Discover practical technology education designed to help you learn, build and grow in
            an evolving digital world.
          </motion.p>
          <motion.div variants={fadeUp} transition={transitionSlow} className="mt-8 flex flex-col gap-3 md:flex-row">
            <Link
              to="/register"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-lime px-6 font-semibold text-matte transition hover:bg-[#d6ff3d]"
            >
              Register
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/courses"
              className="inline-flex h-12 items-center justify-center rounded-full border border-line px-6 font-semibold text-warm transition hover:border-lime hover:text-lime"
            >
              Explore Courses
            </Link>
          </motion.div>
        </motion.div>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transitionSlow, delay: 0.12 }}
          className="relative"
        >
          <div className="rounded-[32px] border border-line bg-charcoal/90 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">Learning studio</p>
              <span className="rounded-full bg-lime px-3 py-1 text-xs font-semibold text-matte">Live path</span>
            </div>
            <div className="mt-5 rounded-[24px] border border-line bg-olive p-5">
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-lime" aria-hidden="true" />
                <p className="font-display text-xl">From interest to practice</p>
              </div>
              <ol className="mt-5 grid gap-3 text-sm text-muted">
                <li className="rounded-2xl border border-line bg-charcoal px-4 py-3">01 Discover a learning direction</li>
                <li className="rounded-2xl border border-line bg-charcoal px-4 py-3">02 Explore programs and workshops</li>
                <li className="rounded-2xl border border-lime/40 bg-charcoal px-4 py-3 text-warm">03 Practice, assess, and continue</li>
              </ol>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-line bg-matte p-4">
                <Sparkles className="h-4 w-4 text-lime" aria-hidden="true" />
                <p className="mt-3 text-sm text-warm">AI learning tools</p>
                <p className="mt-1 text-xs text-muted">Guidance, paths, practice</p>
              </div>
              <div className="rounded-2xl border border-line bg-matte p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-mint">Focus</p>
                <p className="mt-3 text-sm text-warm">Practical skills</p>
                <p className="mt-1 text-xs text-muted">Clear structure, real work</p>
              </div>
            </div>
          </div>
        </motion.div>
      </Container>
    </section>
  );
}
