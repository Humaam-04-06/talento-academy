import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';
import { cn } from '@/utils/cn';

export type ToastTone = 'info' | 'success' | 'error';

interface ToastProps {
  title: string;
  description?: string;
  tone?: ToastTone;
  onClose?: () => void;
}

export function Toast({ title, description, tone = 'info', onClose }: ToastProps) {
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? CircleAlert : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex w-full items-start gap-3 rounded-2xl border bg-[#171914]/95 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.35)] backdrop-blur-md',
        tone === 'success' && 'border-lime/40',
        tone === 'error' && 'border-red-400/50',
        tone === 'info' && 'border-line'
      )}
    >
      <span
        className={cn(
          'mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full',
          tone === 'success' && 'bg-lime/15 text-lime',
          tone === 'error' && 'bg-red-400/15 text-red-300',
          tone === 'info' && 'bg-olive text-mint'
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-warm">{title}</p>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {onClose ? (
        <button
          type="button"
          aria-label="Dismiss notification"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted hover:bg-olive hover:text-warm"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
