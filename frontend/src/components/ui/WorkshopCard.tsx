import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { Workshop } from '@/types/catalogue';

interface WorkshopCardProps {
  workshop: Workshop;
}

export function WorkshopCard({ workshop }: WorkshopCardProps) {
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3">
        <Badge>{workshop.format}</Badge>
        {workshop.demo ? <Badge tone="neutral">Demo preview</Badge> : null}
      </div>
      <h3 className="mt-5 font-display text-2xl text-warm">{workshop.title}</h3>
      <p className="mt-3 flex-1 text-sm text-muted">{workshop.description}</p>
      <p className="mt-4 text-sm text-mint">{workshop.scheduleLabel}</p>
      <Link
        to="/workshops"
        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-lime hover:text-mint"
      >
        Explore workshop
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </Card>
  );
}
