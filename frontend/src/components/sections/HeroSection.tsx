import { motion } from 'framer-motion';
import { BookOpen, Sparkles } from 'lucide-react';
import CursorRingField from '@/components/originkit/ui/cursor-ring-field';
import { Badge } from '@/components/ui/Badge';
import CircularGallery, { type CircularGalleryItem } from '@/components/ui/CircularGallery';
import { Container } from '@/components/ui/Container';
import { SlideFillLink } from '@/components/ui/SlideFill';
import StrokeText from '@/components/ui/StrokeText';
import { TinctureButton } from '@/components/ui/TinctureButton';
import { useDeviceTier } from '@/hooks/useDeviceTier';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { fadeUp, stagger, transitionSlow } from '@/utils/motion';

const HERO_GALLERY_ITEMS: CircularGalleryItem[] = [
  { image: '/catalogue/course-ai.jpg', text: 'AI Engineering' },
  { image: '/catalogue/course-fullstack.jpg', text: 'Full-Stack Dev' },
  { image: '/catalogue/course-design.jpg', text: 'UI/UX Design' },
  { image: '/catalogue/workshop-react.jpg', text: 'React Labs' },
  { image: '/catalogue/workshop-portfolio.jpg', text: 'Portfolio Studio' },
  { image: '/catalogue/workshop-interview.jpg', text: 'Mock Interviews' },
];

export function HeroSection() {
  const reduced = usePrefersReducedMotion();
  const { tier, isCompact } = useDeviceTier();
  const showRingField = !reduced && tier !== 'low';
  const galleryDpr = tier === 'high' ? 1.5 : tier === 'medium' ? 1.25 : 1;

  return (
    <section className="relative flex min-h-[calc(100svh-84px)] flex-col justify-between overflow-x-clip overflow-y-hidden border-b border-line bg-matte">
      {showRingField ? (
        <div className="pointer-events-none absolute inset-0 opacity-85" aria-hidden="true">
          <CursorRingField
            background="#10110f"
            colors={['#c8ff00', '#b8d8a5', '#3d5214']}
            density={tier === 'high' ? 240 : 140}
            dotSize={isCompact ? 72 : 85}
            speed={tier === 'high' ? 6 : 4.5}
            cameraDistance={195}
            ring={{ radius: 8, width: 6, push: tier === 'high' ? 40 : 28, turbulence: tier === 'high' ? 85 : 55 }}
          />
        </div>
      ) : null}
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-35" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(circle_at_20%_0%,_rgba(200,255,0,0.14),_transparent_46%)]" />
      <Container className="relative grid w-full flex-1 items-center gap-8 pb-4 pt-8 sm:gap-10 sm:pt-10 md:gap-12 md:pb-6 md:pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:pt-14">
        <motion.div initial={reduced ? false : 'hidden'} animate="show" variants={stagger}>
          <motion.div variants={fadeUp} transition={transitionSlow}>
            <Badge>Technology learning center</Badge>
          </motion.div>
          <motion.h1
            variants={fadeUp}
            transition={transitionSlow}
            className="mt-5 flex max-w-2xl flex-col gap-1 font-display leading-none tracking-tight sm:mt-6"
            aria-label="Build Skills. Create Impact. Shape Your Future."
          >
            <StrokeText
              text="Build Skills. Create"
              strokeColor="#c8ff00"
              fillColor="#f5f5f0"
              strokeWidth={1.5}
              drawDuration={1.35}
              fillDelay={0.12}
              stagger={0.04}
              ease="power2.out"
              trigger="mount"
              fillMode="wipe"
              wipeFrom="left"
              fontFamily="'Space Grotesk', 'Segoe UI', sans-serif"
              fontSize={74}
              fontWeight={700}
              letterSpacing={-2.5}
              hoverRedraw={!isCompact}
            />
            <StrokeText
              text="Impact. Shape Your"
              strokeColor="#c8ff00"
              fillColor="#f5f5f0"
              strokeWidth={1.5}
              drawDuration={1.5}
              fillDelay={0.18}
              stagger={0.04}
              ease="power2.out"
              trigger="mount"
              fillMode="wipe"
              wipeFrom="left"
              fontFamily="'Space Grotesk', 'Segoe UI', sans-serif"
              fontSize={74}
              fontWeight={700}
              letterSpacing={-2.5}
              hoverRedraw={!isCompact}
            />
            <StrokeText
              text="Future."
              strokeColor="#c8ff00"
              fillColor="#c8ff00"
              strokeWidth={1.5}
              drawDuration={1.25}
              fillDelay={0.22}
              stagger={0.045}
              ease="power2.out"
              trigger="mount"
              fillMode="wipe"
              wipeFrom="left"
              fontFamily="'Space Grotesk', 'Segoe UI', sans-serif"
              fontSize={74}
              fontWeight={700}
              letterSpacing={-2.5}
              hoverRedraw={!isCompact}
            />
          </motion.h1>
          <motion.p variants={fadeUp} transition={transitionSlow} className="mt-5 max-w-xl text-base text-muted sm:mt-6 sm:text-lg">
            Discover practical technology education designed to help you learn, build and grow in
            an evolving digital world.
          </motion.p>
          <motion.div
            variants={fadeUp}
            transition={transitionSlow}
            className="mt-7 flex flex-col items-stretch gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-4"
          >
            <TinctureButton
              label="Register"
              to="/register"
              size="lg"
              width={980}
              renderer={tier === 'high' ? 'webgl' : 'css'}
              className="w-full sm:w-auto"
            />
            <SlideFillLink to="/courses" variant="outline" size="lg" className="w-full sm:w-auto">
              Explore Courses
            </SlideFillLink>
          </motion.div>
        </motion.div>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transitionSlow, delay: 0.12 }}
          className="relative"
        >
          <div className="rounded-[24px] border border-line bg-charcoal/90 p-4 sm:rounded-[32px] sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">Learning studio</p>
              <span className="rounded-full bg-lime px-3 py-1 text-xs font-semibold text-matte">Live path</span>
            </div>
            <div className="mt-4 rounded-[20px] border border-line bg-olive p-4 sm:mt-5 sm:rounded-[24px] sm:p-5">
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 shrink-0 text-lime" aria-hidden="true" />
                <p className="font-display text-lg sm:text-xl">From interest to practice</p>
              </div>
              <ol className="mt-4 grid gap-2.5 text-sm text-muted sm:mt-5 sm:gap-3">
                <li className="rounded-2xl border border-line bg-charcoal px-4 py-3">01 Discover a learning direction</li>
                <li className="rounded-2xl border border-line bg-charcoal px-4 py-3">02 Explore programs and workshops</li>
                <li className="rounded-2xl border border-lime/40 bg-charcoal px-4 py-3 text-warm">03 Practice, assess, and continue</li>
              </ol>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:mt-4 sm:grid-cols-2">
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

      <div
        className="pointer-events-none relative z-10 h-[220px] w-full select-none sm:h-[290px] md:h-[340px] lg:h-[390px]"
        aria-hidden="true"
      >
        <CircularGallery
          items={HERO_GALLERY_ITEMS}
          bend={isCompact ? 2.8 : 4.5}
          itemSize={isCompact ? 0.92 : 0.96}
          itemAspect={0.78}
          gap={isCompact ? 0.22 : 0.26}
          borderRadius={0.05}
          wave={tier === 'low' ? 0 : 1}
          fadeEdges={0.14}
          shadow={tier === 'low' ? 0.15 : 0.28}
          textColor="#f5f5f0"
          font="600 28px Space Grotesk"
          fontUrl="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700&display=swap"
          scrollEase={0.05}
          snap={false}
          autoScroll={reduced ? 0 : 0.85}
          openOnClick={false}
          dpr={galleryDpr}
          intro
        />
      </div>
    </section>
  );
}
