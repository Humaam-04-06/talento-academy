import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, id, className, ...props },
  ref
) {
  const fieldId = id ?? props.name ?? label.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="grid gap-2">
      <label htmlFor={fieldId} className="text-sm font-medium text-warm">
        {label}
      </label>
      <textarea
        ref={ref}
        id={fieldId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cn(
          'min-h-32 w-full rounded-2xl border bg-[#1c1f1a] px-4 py-3 text-warm placeholder:text-muted',
          'transition duration-200 hover:border-mint/30 focus:border-lime focus:bg-[#181b16] focus:shadow-[0_0_0_4px_rgba(200,255,0,0.12)]',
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
