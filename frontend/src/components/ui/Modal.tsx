import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}

export function Modal({ open, title, description, onClose, children, wide = false }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-matte/75 p-0 backdrop-blur-md md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="academy-modal-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] border border-line bg-charcoal p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] md:rounded-[28px] md:p-6 ${
          wide ? 'md:max-w-3xl' : 'md:max-w-xl'
        }`}
      >
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 id="academy-modal-title" className="font-display text-2xl sm:text-3xl">
              {title}
            </h2>
            {description ? <p className="mt-2 text-sm text-muted">{description}</p> : null}
          </div>
          <Button variant="icon" onClick={onClose} icon={<X className="h-4 w-4" />}>
            Close
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
