import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

interface PasswordFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField({ label, error, hint, id, className, ...props }, ref) {
    const [visible, setVisible] = useState(false);
    const fieldId = id ?? props.name ?? label.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="grid gap-2">
        <label htmlFor={fieldId} className="text-sm font-medium text-warm">
          {label}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={fieldId}
            type={visible ? 'text' : 'password'}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${fieldId}-error` : undefined}
            className={cn(
              'h-12 w-full rounded-2xl border bg-olive/70 px-4 pr-12 text-warm placeholder:text-muted',
              'transition duration-200 focus:border-lime focus:bg-charcoal',
              error ? 'border-red-400' : 'border-line',
              className
            )}
            {...props}
          />
          <button
            type="button"
            className="absolute inset-y-0 right-3 my-auto inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:text-warm"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {hint && !error ? <p className="text-sm text-muted">{hint}</p> : null}
        {error ? (
          <p id={`${fieldId}-error`} className="text-sm text-red-300">
            {error}
          </p>
        ) : null}
      </div>
    );
  }
);
