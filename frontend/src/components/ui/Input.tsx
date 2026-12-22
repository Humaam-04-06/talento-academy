import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  icon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, icon, id, className, type = 'text', ...props },
  ref
) {
  const fieldId = id ?? props.name ?? label.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="grid gap-2">
      <label htmlFor={fieldId} className="text-sm font-medium text-warm">
        {label}
      </label>
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted">
            {icon}
          </span>
        ) : null}
        <input
          ref={ref}
          id={fieldId}
          type={type}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
          className={cn(
            'h-12 w-full rounded-2xl border bg-[#1c1f1a] text-warm placeholder:text-muted',
            'transition duration-200 hover:border-mint/30 focus:border-lime focus:bg-[#181b16] focus:shadow-[0_0_0_4px_rgba(200,255,0,0.12)]',
            icon ? 'pl-11 pr-4' : 'px-4',
            error ? 'border-red-400' : 'border-line',
            className
          )}
          {...props}
        />
      </div>
      {hint && !error ? (
        <p id={`${fieldId}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${fieldId}-error`} className="text-sm text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
});
