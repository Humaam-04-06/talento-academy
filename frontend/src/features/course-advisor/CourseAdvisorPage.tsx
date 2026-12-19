import { AiWorkspace } from '@/components/ui/AiWorkspace';

export function CourseAdvisorPage() {
  return (
    <AiWorkspace
      eyebrow="AI feature"
      title="Personalized Course Advisor"
      description="Describe your interests and goals. Recommendations appear only when the advisor service returns a real response."
      endpoint="/api/ai/course-advisor"
      promptLabel="What would you like help choosing?"
      placeholder="I want to start learning web development and understand which program fits a beginner."
    />
  );
}
