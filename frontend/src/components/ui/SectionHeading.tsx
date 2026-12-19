import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  tone?: 'dark' | 'light';
  align?: 'left' | 'center';
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  tone = 'dark',
  align = 'left',
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        'mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between',
        align === 'center' && 'md:flex-col md:items-center md:text-center'
      )}
    >
      <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
        {eyebrow ? <Badge tone={tone === 'light' ? 'ink' : 'lime'}>{eyebrow}</Badge> : null}
        <h2
          className={cn(
            'mt-4 font-display text-3xl leading-tight tracking-tight md:text-5xl',
            tone === 'light' ? 'text-ink' : 'text-warm'
          )}
        >
          {title}
        </h2>
        {description ? (
          <p className={cn('mt-3 text-base md:text-lg', tone === 'light' ? 'text-stone' : 'text-muted')}>
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
