import { motion } from 'framer-motion';
import { useCallback, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { MobileNavigation } from '@/components/layout/MobileNavigation';
import { ProfileDropdown } from '@/components/layout/ProfileDropdown';
import { AiNavDropdown } from '@/components/navigation/AiNavDropdown';
import { Logo } from '@/components/ui/Logo';
import {
  MobileNav,
  MobileNavHeader,
  MobileNavToggle,
  Navbar,
  NavBody,
} from '@/components/ui/resizable-navbar';
import { TinctureButton } from '@/components/ui/TinctureButton';
import { primaryLinks } from '@/data/navigation';
import { useAuth } from '@/features/authentication/AuthProvider';
import { cn } from '@/utils/cn';

export function Header() {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const closeMenu = useCallback(() => setOpen(false), []);
  const { isAuthenticated } = useAuth();

  return (
    <>
      <Navbar>
        {/* Desktop Resizable Navbar */}
        <NavBody>
          <Link to="/" className="relative z-20 flex shrink-0 items-center" aria-label="Talento Academy home">
            <Logo />
          </Link>

          <nav
            className="hidden flex-1 items-center justify-center gap-0.5 lg:flex"
            aria-label="Primary"
            onMouseLeave={() => setHovered(null)}
          >
            {primaryLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onMouseEnter={() => setHovered(link.to)}
                className={({ isActive }) =>
                  cn(
                    'relative whitespace-nowrap px-3.5 py-2 text-sm font-medium transition-colors',
                    isActive ? 'text-lime' : 'text-muted hover:text-warm'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {hovered === link.to ? (
                      <motion.span
                        layoutId="navbar-hover-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-olive/90"
                      />
                    ) : null}
                    <span className="relative z-10">{link.label}</span>
                    {isActive ? (
                      <span className="absolute bottom-0.5 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full bg-lime" />
                    ) : null}
                  </>
                )}
              </NavLink>
            ))}
            <div className="relative z-10 pl-1">
              <AiNavDropdown />
            </div>
          </nav>

          <div className="relative z-20 flex shrink-0 items-center gap-3">
            {isAuthenticated ? (
              <ProfileDropdown />
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-semibold text-warm transition hover:text-lime"
                >
                  Login
                </Link>
                <div className="inline-flex items-center">
                  <TinctureButton label="Register" to="/register" size="sm" renderer="css" />
                </div>
              </>
            )}
          </div>
        </NavBody>

        {/* Mobile Resizable Navbar */}
        <MobileNav>
          <MobileNavHeader>
            <Link to="/" className="flex items-center" aria-label="Talento Academy home">
              <Logo />
            </Link>
            <div className="flex items-center gap-2.5">
              {isAuthenticated ? <ProfileDropdown /> : null}
              <MobileNavToggle isOpen={open} onClick={() => setOpen((value) => !value)} />
            </div>
          </MobileNavHeader>
        </MobileNav>
      </Navbar>

      <div id="mobile-navigation">
        <MobileNavigation open={open} onClose={closeMenu} />
      </div>
    </>
  );
}
