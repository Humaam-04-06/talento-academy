import { EmptyState } from '@/components/ui/EmptyState';

interface DashboardSectionPageProps {
  eyebrow: string;
  title: string;
  description: string;
}

export function DashboardSectionPage({ eyebrow, title, description }: DashboardSectionPageProps) {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">{eyebrow}</p>
      <h1 className="mt-3 font-display text-4xl">{title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{description}</p>
      <div className="mt-8">
        <EmptyState
          title="Waiting for live academy records"
          description="This dashboard shell is ready. Records will appear here when the matching backend APIs return real data."
        />
      </div>
    </div>
  );
}
