import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

export function Card({ children, className, ...props }: CardProps) {
  return (
    <article
      className={cn(
        'rounded-[24px] border border-line bg-charcoal p-6 transition duration-200 hover:-translate-y-0.5 hover:border-mint/40',
        className
      )}
      {...props}
    >
      {children}
    </article>
  );
}
