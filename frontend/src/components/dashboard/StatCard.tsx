import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  to?: string;
  icon?: ReactNode;
}

export function StatCard({ label, value, hint, to, icon }: StatCardProps) {
  const content = (
    <article className="rounded-[28px] border border-line bg-charcoal p-5 shadow-[0_12px_30px_rgba(0,0,0,0.16)] transition hover:-translate-y-0.5 hover:border-lime/40">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted">{label}</p>
        {icon}
      </div>
      <p className="mt-4 font-display text-4xl text-lime">{value}</p>
      {hint ? <p className="mt-2 text-sm text-muted">{hint}</p> : null}
    </article>
  );

  return to ? <Link to={to}>{content}</Link> : content;
}
