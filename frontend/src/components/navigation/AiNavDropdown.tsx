import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { aiLinks } from '@/data/navigation';
import { cn } from '@/utils/cn';

export function AiNavDropdown() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="inline-flex items-center gap-1 text-sm text-muted transition hover:text-warm"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        AI Learning
        <ChevronDown className={cn('h-4 w-4 transition', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open ? (
        <div
          id={menuId}
          className="absolute left-0 top-full z-40 mt-4 w-80 rounded-[24px] border border-line bg-charcoal p-3 shadow-[0_20px_60px_rgba(0,0,0,0.35)]"
        >
          <NavLink
            to="/ai"
            className="mb-2 block rounded-2xl px-3 py-2 text-sm font-semibold text-lime hover:bg-olive"
            onClick={() => setOpen(false)}
          >
            Explore the AI learning suite
          </NavLink>
          {aiLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setOpen(false)}
              className="block rounded-2xl px-3 py-2 hover:bg-olive"
            >
              <span className="block text-sm text-warm">{link.label}</span>
              <span className="mt-1 block text-xs text-muted">{link.detail}</span>
            </NavLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}
