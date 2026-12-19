import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

interface WorkshopCardProps {
  title: string;
  format: string;
  schedule: string;
  sample?: boolean;
}

export function WorkshopCard({
  title,
  format,
  schedule,
  sample = false,
}: WorkshopCardProps) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <Badge>{format}</Badge>
        {sample ? <Badge tone="neutral">Sample content</Badge> : null}
      </div>
      <h3 className="mt-5 font-display text-2xl text-warm">{title}</h3>
      <p className="mt-3 text-sm text-muted">{schedule}</p>
    </Card>
  );
}
