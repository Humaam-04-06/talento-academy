import { cn } from '@/utils/cn';

interface LogoProps {
  className?: string;
  showAcademy?: boolean;
  compact?: boolean;
  tone?: 'dark' | 'light';
}

export function Logo({
  className,
  showAcademy = true,
  compact = false,
  tone = 'dark',
}: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <img
        src="/talento-logo.png"
        alt="Talento"
        className={cn('w-auto object-contain', compact ? 'h-11' : 'h-12')}
      />
      {showAcademy ? (
        <span
          className={cn(
            'hidden font-display text-lg tracking-tight md:inline',
            tone === 'light' ? 'text-ink' : 'text-warm'
          )}
        >
          Academy
        </span>
      ) : null}
    </span>
  );
}
