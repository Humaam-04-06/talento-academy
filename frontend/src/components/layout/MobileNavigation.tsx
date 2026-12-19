import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { aiLinks, primaryLinks } from '@/data/navigation';
import { useAuth } from '@/features/authentication/AuthProvider';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { cn } from '@/utils/cn';

interface MobileNavigationProps {
  open: boolean;
  onClose: () => void;
}

export function MobileNavigation({ open, onClose }: MobileNavigationProps) {
  const reduced = usePrefersReducedMotion();
  const location = useLocation();
  const { isAuthenticated, logout } = useAuth();

  useEffect(() => {
    onClose();
  }, [location.pathname, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-40 lg:hidden"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <button
            type="button"
            className="absolute inset-0 bg-matte/70"
            aria-label="Close navigation"
            onClick={onClose}
          />
          <motion.nav
            aria-label="Mobile"
            className="absolute right-0 top-0 flex h-full w-[min(100%,22rem)] flex-col overflow-y-auto border-l border-line bg-charcoal p-6"
            initial={reduced ? false : { x: 32 }}
            animate={{ x: 0 }}
            exit={reduced ? undefined : { x: 32 }}
            transition={{ duration: 0.28 }}
          >
            <div className="mb-8 flex items-center justify-between">
              <Logo compact />
              <Button variant="icon" icon={<X className="h-4 w-4" />} onClick={onClose}>
                Close menu
              </Button>
            </div>
            <div className="grid gap-2">
              {primaryLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-2xl px-4 py-3 text-base transition',
                      isActive ? 'bg-lime text-matte' : 'text-warm hover:bg-matte'
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </div>
            <p className="mt-6 px-4 text-xs font-semibold uppercase tracking-[0.18em] text-mint">
              AI Learning
            </p>
            <div className="mt-2 grid gap-2">
              {aiLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-2xl px-4 py-3 text-sm transition',
                      isActive ? 'bg-lime text-matte' : 'text-warm hover:bg-matte'
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </div>
            <div className="mt-auto grid gap-3 pt-8">
              {isAuthenticated ? (
                <Button variant="outline" onClick={logout}>
                  Log out
                </Button>
              ) : (
                <NavLink
                  to="/login"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-line font-semibold text-warm"
                >
                  Login
                </NavLink>
              )}
              <NavLink
                to="/register"
                className="inline-flex h-12 items-center justify-center rounded-full bg-lime font-semibold text-matte"
              >
                Join Academy
              </NavLink>
            </div>
          </motion.nav>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
