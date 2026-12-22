import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 rounded-[28px] border border-line bg-charcoal/70 p-5 md:mb-8 md:flex-row md:items-end md:justify-between md:p-6">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lime">{eyebrow}</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl">{title}</h1>
        {description ? <p className="mt-3 max-w-2xl text-sm text-muted sm:text-base">{description}</p> : null}
      </div>
      {action ? <div className="flex w-full flex-wrap gap-2 md:w-auto md:justify-end">{action}</div> : null}
    </div>
  );
}
