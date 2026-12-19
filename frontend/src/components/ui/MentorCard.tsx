import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

interface MentorCardProps {
  name: string;
  expertise: string;
  availability: string;
  sample?: boolean;
}

export function MentorCard({
  name,
  expertise,
  availability,
  sample = false,
}: MentorCardProps) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <Badge tone="mint">{availability}</Badge>
        {sample ? <Badge tone="neutral">Sample content</Badge> : null}
      </div>
      <h3 className="mt-5 font-display text-2xl text-warm">{name}</h3>
      <p className="mt-3 text-sm text-muted">{expertise}</p>
    </Card>
  );
}
