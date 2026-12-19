import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'Please try again in a moment.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="rounded-[24px] border border-line bg-charcoal px-6 py-10 text-center">
      <AlertCircle className="mx-auto h-8 w-8 text-red-300" aria-hidden="true" />
      <h3 className="mt-4 font-display text-2xl">{title}</h3>
      <p className="mt-2 text-muted">{description}</p>
      {onRetry ? (
        <div className="mt-6">
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : null}
    </div>
  );
}
