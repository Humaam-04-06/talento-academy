import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface BadgeProps {
  children: ReactNode;
  tone?: 'lime' | 'mint' | 'neutral' | 'ink';
}

export function Badge({ children, tone = 'lime' }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase',
        tone === 'lime' && 'bg-lime text-matte',
        tone === 'mint' && 'bg-mint/15 text-mint',
        tone === 'neutral' && 'border border-line text-muted',
        tone === 'ink' && 'bg-matte text-lime'
      )}
    >
      {children}
    </span>
  );
}
