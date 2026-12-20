import { Link, Outlet } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-matte text-warm lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden overflow-hidden border-r border-line lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-70" />
        <div className="pointer-events-none absolute -left-16 top-24 h-72 w-72 rounded-full bg-lime/10 blur-3xl" />
        <Link to="/" aria-label="Talento Academy home">
          <Logo />
        </Link>
        <div className="relative max-w-lg">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-lime">Talento Academy</p>
          <h1 className="mt-5 font-display text-5xl leading-[0.95]">
            A focused place to learn technology with intent.
          </h1>
          <p className="mt-5 text-lg text-muted">
            Sign in with your academy account, or register to start a student admission application.
          </p>
          <div className="mt-10 grid gap-4">
            {['Practical technology learning', 'Structured next steps', 'AI-assisted guidance'].map(
              (item) => (
                <div key={item} className="rounded-2xl border border-line bg-charcoal/80 px-4 py-3 text-sm">
                  {item}
                </div>
              )
            )}
          </div>
        </div>
        <p className="relative text-sm text-muted">Premium technology education, designed for clarity.</p>
      </aside>
      <div className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-4 lg:hidden">
          <Link to="/" aria-label="Talento Academy home">
            <Logo compact />
          </Link>
          <Link to="/" className="text-sm text-muted hover:text-warm">
            Back home
          </Link>
        </div>
        <div className="flex flex-1 items-center px-5 py-10 sm:px-10">
          <div className="mx-auto w-full max-w-md">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
