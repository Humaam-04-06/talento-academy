import { Menu, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { MobileNavigation } from '@/components/layout/MobileNavigation';
import { ProfileDropdown } from '@/components/layout/ProfileDropdown';
import { AiNavDropdown } from '@/components/navigation/AiNavDropdown';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Logo } from '@/components/ui/Logo';
import { primaryLinks } from '@/data/navigation';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useScrollHeader } from '@/hooks/useScrollHeader';
import { cn } from '@/utils/cn';

export function Header() {
  const scrolled = useScrollHeader();
  const [open, setOpen] = useState(false);
  const closeMenu = useCallback(() => setOpen(false), []);
  const { isAuthenticated } = useAuth();

  return (
    <header
      className={cn(
        'sticky top-0 z-30 border-b transition duration-300',
        scrolled ? 'border-line bg-matte/90 backdrop-blur-md' : 'border-transparent bg-matte/80 backdrop-blur-sm'
      )}
    >
      <Container className="flex h-[84px] items-center justify-between gap-4">
        <Link to="/" className="flex items-center" aria-label="Talento Academy home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          {primaryLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                cn(
                  'relative text-sm transition',
                  isActive ? 'text-lime' : 'text-muted hover:text-warm'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {link.label}
                  <span
                    className={cn(
                      'absolute -bottom-2 left-0 h-0.5 bg-lime transition-all',
                      isActive ? 'w-full' : 'w-0'
                    )}
                  />
                </>
              )}
            </NavLink>
          ))}
          <AiNavDropdown />
        </nav>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <div className="hidden lg:block">
              <ProfileDropdown />
            </div>
          ) : (
            <>
              <Link to="/login" className="hidden text-sm font-semibold text-warm hover:text-lime lg:inline">
                Login
              </Link>
              <Link
                to="/register"
                className="hidden h-11 items-center rounded-full bg-lime px-5 text-sm font-semibold text-matte transition hover:bg-[#d6ff3d] lg:inline-flex"
              >
                Register
              </Link>
            </>
          )}
          {isAuthenticated ? (
            <div className="lg:hidden">
              <ProfileDropdown />
            </div>
          ) : null}
          <Button
            variant="icon"
            className="lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-navigation"
            icon={open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? 'Close menu' : 'Open menu'}
          </Button>
        </div>
      </Container>
      <div id="mobile-navigation">
        <MobileNavigation open={open} onClose={closeMenu} />
      </div>
    </header>
  );
}
