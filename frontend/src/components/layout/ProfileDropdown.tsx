import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/authentication/AuthProvider';
import { dashboardPathForRole, profilePathForRole, settingsPathForRole } from '@/types/auth';

export function ProfileDropdown() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, []);

  if (!user) return null;

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-3 text-sm font-semibold text-warm"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-lime text-xs text-matte">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden max-w-[9rem] truncate sm:inline">{user.name}</span>
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
      </button>
      {open ? (
        <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-line bg-charcoal p-2 shadow-xl" role="menu">
          <Link
            to={dashboardPathForRole(user.role)}
            className="block rounded-xl px-3 py-2 text-sm text-warm hover:bg-olive"
            onClick={() => setOpen(false)}
          >
            My Dashboard
          </Link>
          <Link
            to={profilePathForRole(user.role)}
            className="block rounded-xl px-3 py-2 text-sm text-warm hover:bg-olive"
            onClick={() => setOpen(false)}
          >
            My Profile
          </Link>
          {user.role !== 'student' ? (
            <Link
              to={settingsPathForRole(user.role)}
              className="block rounded-xl px-3 py-2 text-sm text-warm hover:bg-olive"
              onClick={() => setOpen(false)}
            >
              Account Settings
            </Link>
          ) : null}
          <button
            type="button"
            className="block w-full rounded-xl px-3 py-2 text-left text-sm text-warm hover:bg-olive"
            onClick={() => {
              setOpen(false);
              logout();
            }}
          >
            Logout
          </button>
        </div>
      ) : null}
    </div>
  );
}
