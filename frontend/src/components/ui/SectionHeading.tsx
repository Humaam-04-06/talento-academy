import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: SectionHeadingProps) {
  return (
    <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow ? <Badge>{eyebrow}</Badge> : null}
        <h2 className="mt-4 font-display text-3xl tracking-tight text-warm md:text-5xl">
          {title}
        </h2>
        {description ? <p className="mt-3 text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
