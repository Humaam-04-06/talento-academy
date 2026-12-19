import { AiWorkspace } from '@/components/ui/AiWorkspace';

export function MockInterviewPage() {
  return (
    <AiWorkspace
      eyebrow="AI feature"
      title="Mock Interview Coach"
      description="Start a practice prompt. Interview feedback is shown only when the academy service is available."
      endpoint="/api/ai/mock-interview"
      promptLabel="What role or topic should the practice cover?"
      placeholder="I want to practice a junior web developer interview."
    />
  );
}
