import { Menu, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/features/authentication/AuthProvider';
import { cn } from '@/utils/cn';

export interface DashboardNavItem {
  to: string;
  label: string;
}

function usesExactMatch(to: string, items: DashboardNavItem[]) {
  const hasOwnNestedNav = items.some((item) => item.to !== to && item.to.startsWith(`${to}/`));
  if (hasOwnNestedNav) return true;
  return to !== '/student/courses';
}

interface DashboardLayoutProps {
  title: string;
  items: DashboardNavItem[];
  footer?: ReactNode;
}

export function DashboardLayout({ title, items, footer }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="grid gap-1" aria-label={`${title} navigation`}>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={usesExactMatch(item.to, items)}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            cn(
              'rounded-2xl px-4 py-3 text-sm transition',
              isActive ? 'bg-lime text-matte' : 'text-muted hover:bg-olive hover:text-warm'
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-matte text-warm">
      <header className="sticky top-0 z-20 border-b border-line bg-matte/90 backdrop-blur-md">
        <div className="flex h-[84px] items-center justify-between gap-4 px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="icon"
              className="lg:hidden"
              icon={open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? 'Close dashboard menu' : 'Open dashboard menu'}
            </Button>
            <Link to="/" aria-label="Talento Academy home">
              <Logo compact />
            </Link>
            <p className="hidden text-sm text-muted md:block">{title}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-sm text-muted hover:text-lime">
              Public site
            </Link>
            <span className="hidden text-sm text-muted sm:inline">{user?.name}</span>
            <Button variant="outline" size="sm" onClick={logout}>
              Logout
            </Button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[260px_1fr]">
        <aside className="hidden border-r border-line p-5 lg:block">{nav}</aside>
        {open ? <div className="border-b border-line p-5 lg:hidden">{nav}</div> : null}
        <main className="p-5 md:p-8">
          <Outlet />
          {footer}
        </main>
      </div>
    </div>
  );
}
