import { AnimatePresence, motion } from 'framer-motion';
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { PublicFaqWidget } from '@/components/ai/PublicFaqWidget';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { transitionBase } from '@/utils/motion';

export function MainLayout() {
  const location = useLocation();
  const reduced = usePrefersReducedMotion();

  return (
    <div className="flex min-h-screen flex-col bg-matte text-warm">
      <Header />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={transitionBase}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <PublicFaqWidget />
      <ScrollRestoration />
    </div>
  );
}
