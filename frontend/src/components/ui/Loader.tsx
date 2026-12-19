import { LoaderCircle } from 'lucide-react';

interface LoaderProps {
  label?: string;
}

export function Loader({ label = 'Loading' }: LoaderProps) {
  return (
    <div className="inline-flex items-center gap-3 text-muted" role="status" aria-live="polite">
      <LoaderCircle className="h-5 w-5 animate-spin text-lime" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
