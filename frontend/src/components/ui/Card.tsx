import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  tone?: 'dark' | 'light';
}

export function Card({ children, className, tone = 'dark', ...props }: CardProps) {
  return (
    <article
      className={cn(
        'rounded-[28px] border p-6 transition duration-200 hover:-translate-y-1',
        tone === 'dark' && 'border-line bg-charcoal hover:border-lime/40',
        tone === 'light' && 'border-black/8 bg-white hover:border-matte/20',
        className
      )}
      {...props}
    >
      {children}
    </article>
  );
}
