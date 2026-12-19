import { CheckCircle2 } from 'lucide-react';

interface SuccessStateProps {
  title: string;
  description: string;
}

export function SuccessState({ title, description }: SuccessStateProps) {
  return (
    <div className="rounded-[24px] border border-mint/30 bg-charcoal px-6 py-10 text-center">
      <CheckCircle2 className="mx-auto h-8 w-8 text-lime" aria-hidden="true" />
      <h3 className="mt-4 font-display text-2xl">{title}</h3>
      <p className="mt-2 text-muted">{description}</p>
    </div>
  );
}
