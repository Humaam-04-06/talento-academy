import { AiWorkspace } from '@/components/ui/AiWorkspace';

export function AssessmentPage() {
  return (
    <AiWorkspace
      eyebrow="AI feature"
      title="Quiz and Assessment"
      description="Request a practice assessment. Questions appear only when the academy service returns them."
      endpoint="/api/ai/assessment"
      promptLabel="Which topic should the assessment cover?"
      placeholder="Create a short quiz on programming fundamentals."
    />
  );
}
