import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';

interface AiFeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  to: string;
}

export function AiFeatureCard({
  icon: Icon,
  title,
  description,
  to,
}: AiFeatureCardProps) {
  return (
    <Card>
      <Icon className="h-6 w-6 text-lime" aria-hidden="true" />
      <h3 className="mt-5 font-display text-2xl text-warm">{title}</h3>
      <p className="mt-2 text-muted">{description}</p>
      <Link to={to} className="mt-5 inline-flex text-sm font-semibold text-lime hover:text-mint">
        Open placeholder
      </Link>
    </Card>
  );
}
