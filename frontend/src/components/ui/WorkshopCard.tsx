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
    <Card className="flex h-full flex-row overflow-hidden p-0">
      <div className="relative w-[40%] shrink-0 self-stretch overflow-hidden bg-olive">
        {workshop.thumbnail ? (
          <img
            src={workshop.thumbnail}
            alt={workshop.title}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-grid opacity-70" />
        )}
      </div>
      <div className="flex w-[60%] min-w-0 flex-col p-3 sm:p-4 md:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{formatLabel[workshop.format]}</Badge>
          {workshop.demo ? <Badge tone="neutral">Demo preview</Badge> : null}
        </div>
        <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-mint sm:mt-4 sm:text-xs sm:tracking-[0.18em]">
          Live workshop
        </p>
        <h3
          className={cn(
            'mt-2 font-display tracking-tight text-warm',
            featured ? 'text-lg sm:text-2xl md:text-3xl' : 'text-lg sm:text-xl md:text-2xl'
          )}
        >
          {workshop.title}
        </h3>
        <p className="mt-2 line-clamp-4 text-xs leading-5 text-muted sm:mt-3 sm:line-clamp-none sm:text-sm sm:leading-6">
          {workshop.description}
        </p>
        <dl className="mt-4 grid gap-2 sm:mt-5 sm:gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-olive/70 p-2.5 sm:p-3">
            <dt className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-mint sm:text-xs sm:tracking-[0.16em]">
              <CalendarDays className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              Date
            </dt>
            <dd className="mt-1.5 break-words text-xs text-warm sm:mt-2 sm:text-sm">{workshop.dateLabel}</dd>
          </div>
          <div className="rounded-2xl border border-line bg-olive/70 p-2.5 sm:p-3">
            <dt className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-mint sm:text-xs sm:tracking-[0.16em]">
              <Clock3 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              Time
            </dt>
            <dd className="mt-1.5 break-words text-xs text-warm sm:mt-2 sm:text-sm">{workshop.timeLabel}</dd>
          </div>
          <div className="rounded-2xl border border-line bg-olive/70 p-2.5 sm:p-3">
            <dt className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-mint sm:text-xs sm:tracking-[0.16em]">
              <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              Format
            </dt>
            <dd className="mt-1.5 text-xs text-warm sm:mt-2 sm:text-sm">{formatLabel[workshop.format]} session</dd>
          </div>
          <div className="rounded-2xl border border-line bg-olive/70 p-2.5 sm:p-3">
            <dt className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-mint sm:text-xs sm:tracking-[0.16em]">
              <UserRound className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              Mentor
            </dt>
            <dd className="mt-1.5 text-xs text-warm sm:mt-2 sm:text-sm">{workshop.mentorName}</dd>
          </div>
        </dl>
        {workshop.mentorExpertise.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
            {workshop.mentorExpertise.slice(0, 4).map((topic) => (
              <span key={topic} className="rounded-full border border-line px-2 py-1 text-[10px] text-muted sm:px-3 sm:text-xs">
                {topic}
              </span>
            ))}
          </div>
        ) : null}
        <div className="mt-auto flex flex-col items-start justify-between gap-3 pt-4 sm:flex-row sm:items-center sm:pt-5">
          <p className="text-xs text-mint sm:text-sm">{workshop.scheduleLabel}</p>
          <Link
            to="/workshops"
            className="inline-flex items-center gap-2 rounded-full bg-lime px-3 py-2 text-xs font-semibold text-matte sm:px-4 sm:text-sm"
          >
            Explore workshop
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
