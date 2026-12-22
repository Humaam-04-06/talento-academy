import { LoaderCircle } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { ButtonProps } from '@/types/ui';

const variantClasses = {
  primary:
    'bg-lime text-matte hover:bg-[#d6ff3d] hover:scale-[1.015] disabled:bg-lime/40 disabled:text-matte/70 disabled:hover:scale-100',
  secondary:
    'bg-charcoal text-warm border border-line hover:border-mint/50 disabled:opacity-50',
  outline:
    'bg-transparent text-warm border border-line hover:border-lime hover:text-lime disabled:opacity-50',
  ghost:
    'bg-transparent text-warm hover:text-lime disabled:opacity-50',
  light:
    'bg-matte text-warm hover:bg-olive disabled:opacity-50',
  icon: 'bg-charcoal text-warm border border-line hover:border-lime hover:text-lime disabled:opacity-50',
};

const sizeClasses = {
  sm: 'h-10 px-4 text-sm',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const isIcon = variant === 'icon';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition duration-200',
        'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-lime',
        'disabled:cursor-not-allowed',
        variantClasses[variant],
        isIcon ? 'h-11 w-11 px-0' : sizeClasses[size],
        className
      )}
      {...props}
    >
      {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
      {isIcon ? <span className="sr-only">{children}</span> : children}
    </button>
  );
}
