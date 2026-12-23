import { LoaderCircle } from 'lucide-react';
import {
  useSlideFillAnimation,
  type SlideFillTheme,
} from '@/components/ui/SlideFill';
import { cn } from '@/utils/cn';
import type { ButtonProps } from '@/types/ui';

const simpleVariantClasses = {
  ghost:
    'bg-transparent text-warm hover:text-lime disabled:opacity-50',
  icon: 'bg-charcoal text-warm border border-line hover:border-lime hover:text-lime disabled:opacity-50',
};

const sizeClasses = {
  sm: 'h-10 px-4 text-sm',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-base',
};

function SlideFillButtonInner({
  variant,
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: ButtonProps & { variant: SlideFillTheme }) {
  const isDisabled = Boolean(disabled || loading);
  const { scope, contentRef, waveLayer, handlers, tokens } = useSlideFillAnimation(
    variant,
    isDisabled
  );

  return (
    <button
      ref={scope}
      type={type}
      disabled={isDisabled}
      className={cn(
        'relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full font-semibold transition-colors duration-200',
        'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-lime',
        'disabled:cursor-not-allowed disabled:opacity-50',
        tokens.baseClass,
        sizeClasses[size],
        className
      )}
      onPointerEnter={(e) => {
        handlers.onPointerEnter();
        onPointerEnter?.(e);
      }}
      onPointerLeave={(e) => {
        handlers.onPointerLeave();
        onPointerLeave?.(e);
      }}
      onFocus={(e) => {
        handlers.onFocus(e);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        handlers.onBlur();
        onBlur?.(e);
      }}
      {...props}
    >
      {waveLayer}
      <span
        ref={contentRef}
        className="relative z-10 inline-flex items-center justify-center gap-2"
        style={{ color: tokens.textColor }}
      >
        {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
        {children}
      </span>
    </button>
  );
}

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
  if (variant === 'ghost' || variant === 'icon') {
    const isIcon = variant === 'icon';

    return (
      <button
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition duration-200',
          'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-lime',
          'disabled:cursor-not-allowed',
          simpleVariantClasses[variant],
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

  return (
    <SlideFillButtonInner
      variant={variant}
      size={size}
      loading={loading}
      icon={icon}
      className={className}
      disabled={disabled}
      type={type}
      {...props}
    >
      {children}
    </SlideFillButtonInner>
  );
}
