import { ArrowUpRight, CalendarDays, Clock3, MapPin, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { Workshop } from '@/types/catalogue';
import { cn } from '@/utils/cn';

interface WorkshopCardProps {
  workshop: Workshop;
  featured?: boolean;
}

const formatLabel: Record<Workshop['format'], string> = {
  online: 'Online',
  'in-person': 'In person',
  hybrid: 'Hybrid',
};

export function WorkshopCard({ workshop, featured = false }: WorkshopCardProps) {
  return (
    <Card className={cn('flex h-full flex-col overflow-hidden p-0', featured && 'lg:flex-row')}>
      <div
        className={cn(
          'relative border-b border-line bg-[radial-gradient(circle_at_top_left,_rgba(200,255,0,0.16),_transparent_52%)] p-6',
          featured ? 'lg:w-[42%] lg:border-b-0 lg:border-r' : ''
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{formatLabel[workshop.format]}</Badge>
          {workshop.demo ? <Badge tone="neutral">Demo preview</Badge> : null}
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-mint">Live workshop</p>
        <h3 className={cn('mt-3 font-display tracking-tight text-warm', featured ? 'text-3xl md:text-4xl' : 'text-2xl')}>
          {workshop.title}
        </h3>
        <p className="mt-4 text-sm leading-6 text-muted">{workshop.description}</p>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-olive/70 p-4">
            <dt className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-mint">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Date
            </dt>
            <dd className="mt-2 text-sm text-warm">{workshop.dateLabel}</dd>
          </div>
          <div className="rounded-2xl border border-line bg-olive/70 p-4">
            <dt className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-mint">
              <Clock3 className="h-4 w-4" aria-hidden="true" />
              Time
            </dt>
            <dd className="mt-2 text-sm text-warm">{workshop.timeLabel}</dd>
          </div>
          <div className="rounded-2xl border border-line bg-olive/70 p-4">
            <dt className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-mint">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Format
            </dt>
            <dd className="mt-2 text-sm text-warm">{formatLabel[workshop.format]} session</dd>
          </div>
          <div className="rounded-2xl border border-line bg-olive/70 p-4">
            <dt className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-mint">
              <UserRound className="h-4 w-4" aria-hidden="true" />
              Mentor
            </dt>
            <dd className="mt-2 text-sm text-warm">{workshop.mentorName}</dd>
          </div>
        </dl>
        {workshop.mentorExpertise.length > 0 ? (
          <div className="mt-5 flex flex-wrap gap-2">
            {workshop.mentorExpertise.slice(0, 4).map((topic) => (
              <span key={topic} className="rounded-full border border-line px-3 py-1 text-xs text-muted">
                {topic}
              </span>
            ))}
          </div>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
          <p className="text-sm text-mint">{workshop.scheduleLabel}</p>
          <Link
            to="/workshops"
            className="inline-flex items-center gap-2 rounded-full bg-lime px-4 py-2 text-sm font-semibold text-matte"
          >
            Explore workshop
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
