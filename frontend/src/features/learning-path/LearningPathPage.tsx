import { AiWorkspace } from '@/components/ui/AiWorkspace';

export function LearningPathPage() {
  return (
    <AiWorkspace
      eyebrow="AI feature"
      title="Smart Learning Path"
      description="Share a learning goal to request a structured path. No roadmap is generated unless the academy service responds."
      endpoint="/api/ai/learning-path"
      promptLabel="What goal should the path support?"
      placeholder="I want a practical path from programming basics to building a small project."
    />
  );
}
