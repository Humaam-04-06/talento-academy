import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function FeatureCard({ icon: Icon, title, description }: FeatureCardProps) {
  return (
    <Card>
      <Icon className="h-6 w-6 text-lime" aria-hidden="true" />
      <h3 className="mt-5 font-display text-2xl text-warm">{title}</h3>
      <p className="mt-2 text-muted">{description}</p>
    </Card>
  );
}
