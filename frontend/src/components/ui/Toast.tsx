import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

export type ToastTone = 'info' | 'success' | 'error';

interface ToastProps {
  title: string;
  description?: string;
  tone?: ToastTone;
  onClose?: () => void;
}

export function Toast({ title, description, tone = 'info', onClose }: ToastProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-charcoal p-4 shadow-none',
        tone === 'success' && 'border-mint/40',
        tone === 'error' && 'border-red-400/40',
        tone === 'info' && 'border-line'
      )}
    >
      <div className="flex-1">
        <p className="font-semibold text-warm">{title}</p>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {onClose ? (
        <Button
          variant="icon"
          aria-label="Dismiss notification"
          icon={<X className="h-4 w-4" />}
          onClick={onClose}
        >
          Dismiss notification
        </Button>
      ) : null}
    </div>
  );
}
