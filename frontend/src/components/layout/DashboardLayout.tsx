import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/features/authentication/AuthProvider';
import { cn } from '@/utils/cn';

export interface DashboardNavItem {
  to: string;
  label: string;
  icon?: ReactNode;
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('talento-sidebar-collapsed') === '1');

  useEffect(() => {
    localStorage.setItem('talento-sidebar-collapsed', collapsed ? '1' : '0');
  }, [collapsed]);

  const nav = (compact: boolean) => (
    <nav className="grid gap-1" aria-label={`${title} navigation`}>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={usesExactMatch(item.to, items)}
          title={item.label}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition',
              compact && 'justify-center px-0',
              isActive ? 'bg-lime text-matte shadow-[0_8px_24px_rgba(200,255,0,0.12)]' : 'text-muted hover:bg-olive hover:text-warm'
            )
          }
        >
          {item.icon ? <span className="grid h-5 w-5 place-items-center">{item.icon}</span> : null}
          {compact ? <span className="sr-only">{item.label}</span> : <span>{item.label}</span>}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(200,255,0,0.06),_transparent_28%),#10110f] text-warm">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-matte/90 backdrop-blur-md">
        <div className="flex h-[76px] items-center justify-between gap-3 px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Button
              variant="icon"
              className="lg:hidden"
              icon={mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              onClick={() => setMobileOpen((value) => !value)}
            >
              {mobileOpen ? 'Close dashboard menu' : 'Open dashboard menu'}
            </Button>
            <Button
              variant="icon"
              className="hidden lg:inline-flex"
              icon={collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              onClick={() => setCollapsed((value) => !value)}
            >
              {collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            </Button>
            <Link to="/" aria-label="Talento Academy home">
              <Logo compact />
            </Link>
            <div className="hidden min-w-0 md:block">
              <p className="text-sm font-semibold text-warm">{title}</p>
              <p className="text-xs text-muted">Talento Academy workspace</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/" className="hidden whitespace-nowrap text-sm text-muted hover:text-lime md:inline">
              Public site
            </Link>
            <div className="hidden items-center gap-2 rounded-full border border-line bg-charcoal px-3 py-1.5 md:flex">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-lime text-xs font-semibold text-matte">
                {user?.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-[10rem] truncate text-sm">{user?.name}</span>
            </div>
            <Button variant="outline" size="sm" onClick={logout}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className={cn('mx-auto grid max-w-[1500px]', collapsed ? 'lg:grid-cols-[88px_1fr]' : 'lg:grid-cols-[272px_1fr]')}>
        <aside
          className={cn(
            'sticky top-[76px] hidden h-[calc(100vh-76px)] border-r border-line/80 bg-charcoal/40 p-4 lg:block',
            collapsed && 'px-3'
          )}
        >
          <p className={cn('mb-4 px-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted', collapsed && 'sr-only')}>
            Navigation
          </p>
          {nav(collapsed)}
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-matte/70 backdrop-blur-sm"
              aria-label="Close dashboard menu"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative h-full w-[min(86vw,320px)] border-r border-line bg-charcoal p-5 shadow-2xl">
              <div className="mb-5 flex items-center justify-between">
                <p className="font-display text-xl">{title}</p>
                <Button variant="icon" icon={<X className="h-4 w-4" />} onClick={() => setMobileOpen(false)}>
                  Close dashboard menu
                </Button>
              </div>
              {nav(false)}
            </aside>
          </div>
        ) : null}

        <main className="min-w-0 p-4 sm:p-6 lg:p-8">
          <Outlet />
          {footer}
        </main>
      </div>
    </div>
  );
}
