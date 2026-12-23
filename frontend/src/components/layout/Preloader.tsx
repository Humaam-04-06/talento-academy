import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

const CURTAIN_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const REVEAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Preloader() {
  const reduced = usePrefersReducedMotion();
  const [show, setShow] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!show || reduced) {
      setShow(false);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let cancelled = false;
    let rafId = 0;
    let exitTimer: ReturnType<typeof setTimeout> | undefined;
    let safetyTimer: ReturnType<typeof setTimeout> | undefined;

    let windowLoaded = document.readyState === 'complete';
    let fontsDone = !document.fonts;
    let paintedFrames = 0;

    const onWindowLoad = () => {
      windowLoaded = true;
    };

    if (!windowLoaded) {
      window.addEventListener('load', onWindowLoad, { once: true });
    }

    document.fonts?.ready?.then(
      () => {
        fontsDone = true;
      },
      () => {
        fontsDone = true;
      }
    );

    // Safety fallback so a slow external asset never traps the preloader
    safetyTimer = setTimeout(() => {
      windowLoaded = true;
      fontsDone = true;
      paintedFrames = 2;
    }, 6000);

    const start = performance.now();
    const minDuration = 550;

    const step = (now: number) => {
      if (cancelled) return;
      paintedFrames += 1;

      const elapsed = now - start;
      const isReady = windowLoaded && fontsDone && paintedFrames >= 2;
      const targetProgress = isReady
        ? Math.min(100, Math.round(Math.min(1, elapsed / minDuration) * 100))
        : Math.min(90, Math.round((1 - Math.exp(-elapsed / 420)) * 92));

      setProgress((prev) => (targetProgress > prev ? targetProgress : prev));

      if (isReady && elapsed >= minDuration && targetProgress >= 100) {
        setProgress(100);
        exitTimer = setTimeout(() => {
          if (!cancelled) setShow(false);
        }, 120);
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (exitTimer) clearTimeout(exitTimer);
      if (safetyTimer) clearTimeout(safetyTimer);
      window.removeEventListener('load', onWindowLoad);
      document.body.style.overflow = previousOverflow;
    };
  }, [show, reduced]);

  const formatted = String(progress).padStart(2, '0');

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="Loading Talento Academy"
          initial={{ y: '0%' }}
          exit={{
            y: '-100%',
            transition: { duration: 0.72, ease: CURTAIN_EASE },
          }}
          className="fixed inset-0 z-[100] flex flex-col justify-between bg-matte text-warm"
        >
          {/* Top architectural metadata bar */}
          <div className="flex items-center justify-between border-b border-line/60 px-6 py-5 md:px-10">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, ease: REVEAL_EASE }}
              className="flex items-center gap-3"
            >
              <img
                src="/talento-logo.png"
                alt=""
                width={26}
                height={26}
                className="h-[26px] w-[26px] object-contain"
              />
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
                Talento Academy
              </span>
            </motion.div>
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.06, ease: REVEAL_EASE }}
              className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted"
            >
              Learning Center
            </motion.span>
          </div>

          {/* Center masked wordmark stage */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden px-6">
            <div className="overflow-hidden py-2">
              <motion.div
                initial={{ y: '105%' }}
                animate={{ y: '0%' }}
                exit={{
                  y: '-105%',
                  transition: { duration: 0.42, ease: CURTAIN_EASE },
                }}
                transition={{ duration: 0.55, ease: REVEAL_EASE }}
                className="flex items-baseline gap-3"
              >
                <span className="font-display text-5xl font-bold tracking-[-0.04em] text-warm sm:text-7xl md:text-8xl">
                  Academy
                </span>
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 shrink-0 bg-lime sm:h-3 sm:w-3"
                />
              </motion.div>
            </div>
          </div>

          {/* Bottom hairline progress bar & tabular counter */}
          <div className="px-6 pb-6 md:px-10 md:pb-8">
            <div className="mb-3 flex items-end justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
                {progress < 100 ? 'Loading' : 'Ready'}
              </span>
              <span className="font-mono text-2xl font-medium tabular-nums leading-none tracking-tight text-warm md:text-3xl">
                {formatted}
                <span className="ml-0.5 text-sm text-lime">%</span>
              </span>
            </div>
            <div className="relative h-[2px] w-full overflow-hidden bg-line">
              <motion.div
                className="h-full origin-left bg-lime"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: progress / 100 }}
                transition={{ duration: 0.14, ease: 'linear' }}
              />
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
