import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { Mentor } from '@/types/catalogue';

interface MentorCardProps {
  mentor: Mentor;
}

export function MentorCard({ mentor }: MentorCardProps) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <Badge tone="mint">{mentor.availability}</Badge>
        {mentor.demo ? <Badge tone="neutral">Demo preview</Badge> : null}
      </div>
      <h3 className="mt-5 font-display text-2xl text-warm">{mentor.name}</h3>
      <p className="mt-3 text-sm text-muted">{mentor.bio}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {mentor.expertise.map((item) => (
          <span key={item} className="rounded-full border border-line px-3 py-1 text-xs text-muted">
            {item}
          </span>
        ))}
      </div>
    </Card>
  );
}
