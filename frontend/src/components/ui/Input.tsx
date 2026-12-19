import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, id, className, type = 'text', ...props },
  ref
) {
  const fieldId = id ?? props.name ?? label.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="grid gap-2">
      <label htmlFor={fieldId} className="text-sm font-medium text-warm">
        {label}
      </label>
      <input
        ref={ref}
        id={fieldId}
        type={type}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cn(
          'h-12 rounded-2xl border bg-charcoal px-4 text-warm placeholder:text-muted',
          'transition duration-200 focus:border-lime',
          error ? 'border-red-400' : 'border-line',
          className
        )}
        {...props}
      />
      {error ? (
        <p id={`${fieldId}-error`} className="text-sm text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
});
