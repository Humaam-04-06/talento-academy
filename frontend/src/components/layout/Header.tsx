import { Menu } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { MobileNavigation } from '@/components/layout/MobileNavigation';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { useScrollHeader } from '@/hooks/useScrollHeader';
import { cn } from '@/utils/cn';

const links = [
  { to: '/courses', label: 'Courses' },
  { to: '/workshops', label: 'Workshops' },
  { to: '/mentors', label: 'Mentors' },
  { to: '/about', label: 'About' },
];

export function Header() {
  const scrolled = useScrollHeader();
  const [open, setOpen] = useState(false);

  return (
    <header
      className={cn(
        'sticky top-0 z-30 border-b transition duration-300',
        scrolled ? 'border-line bg-matte/90 backdrop-blur-md' : 'border-transparent bg-matte'
      )}
    >
      <Container className="flex h-[76px] items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-lime font-display text-sm font-bold text-matte">
            TA
          </span>
          <span className="font-display text-xl tracking-tight">Talento Academy</span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  'text-sm transition',
                  isActive ? 'text-lime' : 'text-muted hover:text-warm'
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            to="/courses"
            className="hidden h-11 items-center rounded-full bg-lime px-5 text-sm font-semibold text-matte transition hover:bg-[#d6ff3d] lg:inline-flex"
          >
            Explore Courses
          </Link>
          <Button
            variant="icon"
            className="lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-navigation"
            icon={<Menu className="h-4 w-4" />}
            onClick={() => setOpen(true)}
          >
            Open menu
          </Button>
        </div>
      </Container>
      <div id="mobile-navigation">
        <MobileNavigation open={open} onClose={() => setOpen(false)} />
      </div>
    </header>
  );
}
