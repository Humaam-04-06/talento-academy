import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/utils/cn';

interface DateFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  hint?: string;
  error?: string;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function parseDate(value: string): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function DateField({ label, value, onChange, min, hint, error }: DateFieldProps) {
  const selected = parseDate(value);
  const minDate = parseDate(min ?? '');
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => startOfMonth(selected ?? new Date()));
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldId = label.toLowerCase().replace(/\s+/g, '-');

  useEffect(() => {
    if (selected) setCursor(startOfMonth(selected));
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const days = useMemo(() => {
    const first = startOfMonth(cursor);
    const startOffset = (first.getDay() + 6) % 7;
    const gridStart = new Date(first);
    gridStart.setDate(first.getDate() - startOffset);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      return date;
    });
  }, [cursor]);

  return (
    <div className="grid gap-2" ref={rootRef}>
      <label htmlFor={fieldId} className="text-sm font-medium text-warm">
        {label}
      </label>
      <button
        id={fieldId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          'flex h-12 w-full items-center justify-between rounded-2xl border bg-[#1c1f1a] px-4 text-left text-warm',
          'transition duration-200 hover:border-mint/40 focus:border-lime focus:shadow-[0_0_0_4px_rgba(200,255,0,0.12)]',
          error ? 'border-red-400' : 'border-line'
        )}
        onClick={() => setOpen((current) => !current)}
      >
        <span className={value ? 'text-warm' : 'text-muted'}>
          {selected ? selected.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) : 'Select a date'}
        </span>
        <CalendarDays className="h-4 w-4 text-mint" aria-hidden="true" />
      </button>
      {open ? (
        <div className="rounded-3xl border border-line bg-charcoal p-4 shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              className="grid h-9 w-9 place-items-center rounded-full border border-line text-warm hover:border-lime hover:text-lime"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <p className="text-sm font-semibold">
              {cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </p>
            <button
              type="button"
              className="grid h-9 w-9 place-items-center rounded-full border border-line text-warm hover:border-lime hover:text-lime"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-[0.14em] text-muted">
            {WEEKDAYS.map((day) => (
              <span key={day} className="py-1">
                {day}
              </span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {days.map((date) => {
              const stamp = toValue(date);
              const inMonth = date.getMonth() === cursor.getMonth();
              const disabled = Boolean(minDate && date < minDate);
              const isSelected = stamp === value;
              return (
                <button
                  key={stamp + String(inMonth)}
                  type="button"
                  disabled={disabled}
                  className={cn(
                    'h-9 rounded-xl text-sm transition',
                    inMonth ? 'text-warm' : 'text-muted/50',
                    isSelected && 'bg-lime font-semibold text-matte',
                    !isSelected && !disabled && 'hover:bg-olive',
                    disabled && 'cursor-not-allowed opacity-30'
                  )}
                  onClick={() => {
                    onChange(stamp);
                    setOpen(false);
                  }}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      {hint && !error ? <p className="text-sm text-muted">{hint}</p> : null}
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
    </div>
  );
}

interface TimeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
}

export function TimeField({ label, value, onChange, error, hint }: TimeFieldProps) {
  const fieldId = label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="grid gap-2">
      <label htmlFor={fieldId} className="text-sm font-medium text-warm">
        {label}
      </label>
      <div className="relative">
        <input
          id={fieldId}
          type="time"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          className={cn(
            'h-12 w-full rounded-2xl border bg-[#1c1f1a] px-4 pr-11 text-warm [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:opacity-0',
            'transition duration-200 hover:border-mint/40 focus:border-lime focus:shadow-[0_0_0_4px_rgba(200,255,0,0.12)]',
            error ? 'border-red-400' : 'border-line'
          )}
        />
        <Clock3 className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mint" aria-hidden="true" />
      </div>
      {hint && !error ? <p className="text-sm text-muted">{hint}</p> : null}
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
    </div>
  );
}

interface DateTimeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function DateTimeField({ label, value, onChange, error }: DateTimeFieldProps) {
  const [datePart, timePart] = value.includes('T') ? value.split('T') : [value.slice(0, 10), value.slice(11, 16)];

  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <DateField
        label={label}
        value={datePart || ''}
        error={error}
        onChange={(nextDate) => onChange(`${nextDate}T${timePart || '18:00'}`)}
      />
      <TimeField
        label={`${label} time`}
        value={timePart || ''}
        error={error}
        onChange={(nextTime) => onChange(`${datePart || toValue(new Date())}T${nextTime}`)}
      />
    </div>
  );
}
