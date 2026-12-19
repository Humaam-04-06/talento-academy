import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

interface CourseCardProps {
  title: string;
  category: string;
  level: string;
  duration: string;
  sample?: boolean;
}

export function CourseCard({
  title,
  category,
  level,
  duration,
  sample = false,
}: CourseCardProps) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <Badge tone="mint">{category}</Badge>
        {sample ? <Badge tone="neutral">Sample content</Badge> : null}
      </div>
      <h3 className="mt-5 font-display text-2xl text-warm">{title}</h3>
      <p className="mt-3 text-sm text-muted">
        {level} · {duration}
      </p>
    </Card>
  );
}
