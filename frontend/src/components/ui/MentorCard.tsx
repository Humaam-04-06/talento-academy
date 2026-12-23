import { Badge } from '@/components/ui/Badge';
import type { Mentor } from '@/types/catalogue';

interface MentorCardProps {
  mentor: Mentor;
  category: string;
}

export function MentorCard({ mentor, category }: MentorCardProps) {
  return (
    <article className="rounded-[28px] border border-line bg-charcoal p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-lime">{category}</p>
          <h3 className="mt-2 font-display text-3xl text-warm">{mentor.name}</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="mint">{mentor.availability}</Badge>
          {mentor.demo ? <Badge tone="neutral">Demo preview</Badge> : null}
        </div>
      </div>
      <p className="mt-4 max-w-3xl text-base leading-7 text-muted">{mentor.bio}</p>
      <dl className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-line bg-olive/40 p-4">
          <dt className="text-xs uppercase tracking-[0.14em] text-muted">Focus area</dt>
          <dd className="mt-2 text-sm text-warm">{category}</dd>
        </div>
        <div className="rounded-2xl border border-line bg-olive/40 p-4">
          <dt className="text-xs uppercase tracking-[0.14em] text-muted">Availability</dt>
          <dd className="mt-2 capitalize text-sm text-warm">{mentor.availability}</dd>
        </div>
        <div className="rounded-2xl border border-line bg-olive/40 p-4">
          <dt className="text-xs uppercase tracking-[0.14em] text-muted">Specialties</dt>
          <dd className="mt-2 text-sm text-warm">{mentor.expertise.length} listed skills</dd>
        </div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-2">
        {mentor.expertise.map((item) => (
          <span key={item} className="rounded-full border border-line px-3 py-1 text-xs text-muted">
            {item}
          </span>
        ))}
      </div>
    </article>
  );
}
