import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-[24px] border border-dashed border-line bg-charcoal px-6 py-12 text-center">
      <Inbox className="mx-auto h-8 w-8 text-mint" aria-hidden="true" />
      <h3 className="mt-4 font-display text-2xl text-warm">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-muted">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
