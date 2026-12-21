import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">{eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl">{title}</h1>
        {description ? <p className="mt-3 max-w-2xl text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
