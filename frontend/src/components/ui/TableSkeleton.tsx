import { Skeleton } from '@/components/ui/Skeleton';

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-[28px] border border-line bg-charcoal">
      <div className="border-b border-line bg-olive/40 px-4 py-4">
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="grid gap-3 p-4">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="grid gap-3 rounded-2xl border border-line/70 p-4 md:grid-cols-4">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
