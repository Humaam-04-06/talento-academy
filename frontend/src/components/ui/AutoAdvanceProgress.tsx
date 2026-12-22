interface AutoAdvanceProgressProps {
  progress: number;
  reduced?: boolean;
}

export function AutoAdvanceProgress({ progress, reduced = false }: AutoAdvanceProgressProps) {
  if (reduced) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-line/80" aria-hidden="true">
      <div className="h-full bg-lime" style={{ width: `${Math.max(0, Math.min(progress, 1)) * 100}%` }} />
    </div>
  );
}
