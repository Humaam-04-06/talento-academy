import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { AuthShowcase } from '@/components/layout/AuthShowcase';
import { Logo } from '@/components/ui/Logo';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { transitionSlow } from '@/utils/motion';

export function AuthLayout() {
  const reduced = usePrefersReducedMotion();

  return (
    <div className="relative min-h-screen overflow-hidden bg-matte text-warm">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(200,255,0,0.14),transparent_34%),radial-gradient(circle_at_88%_78%,rgba(184,216,165,0.10),transparent_32%)]" />
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-40" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1240px] flex-col px-5 py-6 sm:px-8 lg:px-10 lg:py-8">
        <header className="flex items-center justify-between">
          <Link to="/" aria-label="Talento Academy home">
            <Logo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-warm"
          >
            Back home
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>

        <div className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-6">
          <AuthShowcase />

          <div className="mx-auto w-full max-w-[440px] lg:mx-0 lg:justify-self-end">
            <AuthShowcase compact />
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...transitionSlow, delay: 0.06 }}
              className="mt-6 lg:mt-0"
            >
              <div className="rounded-[28px] border border-white/8 bg-[#141612]/90 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.35)] backdrop-blur-xl sm:p-8">
                <Outlet />
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
