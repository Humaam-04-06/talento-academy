import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { cn } from '@/utils/cn';

const links = [
  { to: '/courses', label: 'Courses' },
  { to: '/workshops', label: 'Workshops' },
  { to: '/mentors', label: 'Mentors' },
  { to: '/about', label: 'About' },
];

interface MobileNavigationProps {
  open: boolean;
  onClose: () => void;
}

export function MobileNavigation({ open, onClose }: MobileNavigationProps) {
  const reduced = usePrefersReducedMotion();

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
            className="absolute right-0 top-0 flex h-full w-[min(100%,22rem)] flex-col border-l border-line bg-charcoal p-6"
            initial={reduced ? false : { x: 32 }}
            animate={{ x: 0 }}
            exit={reduced ? undefined : { x: 32 }}
            transition={{ duration: 0.28 }}
          >
            <div className="mb-8 flex items-center justify-between">
              <p className="font-display text-xl">Menu</p>
              <Button variant="icon" icon={<X className="h-4 w-4" />} onClick={onClose}>
                Close menu
              </Button>
            </div>
            <div className="grid gap-2">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={onClose}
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
            <NavLink
              to="/courses"
              onClick={onClose}
              className="mt-auto inline-flex h-12 items-center justify-center rounded-full bg-lime font-semibold text-matte"
            >
              Explore Courses
            </NavLink>
          </motion.nav>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
