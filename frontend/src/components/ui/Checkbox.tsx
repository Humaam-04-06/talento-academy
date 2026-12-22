import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

interface CheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  labelClassName?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, error, id, className, labelClassName, ...props },
  ref
) {
  const fieldId = id ?? props.name ?? label.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="grid gap-2">
      <label htmlFor={fieldId} className="flex items-start gap-3 text-sm text-warm">
        <input
          ref={ref}
          id={fieldId}
          type="checkbox"
          className={cn(
            'mt-1 h-4 w-4 rounded border-line bg-charcoal accent-lime',
            className
          )}
          {...props}
        />
        <span className={labelClassName}>{label}</span>
      </label>
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
    </div>
  );
});
