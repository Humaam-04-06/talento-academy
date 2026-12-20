import { AiWorkspace } from '@/components/ui/AiWorkspace';

export function CourseAdvisorPage() {
  return (
    <AiWorkspace
      eyebrow="AI feature"
      title="Personalized Course Advisor"
      description="Public pages explain this feature. Personalized advice is available after login and uses published academy courses only."
      endpoint="/api/ai/course-advisor"
      promptLabel="What would you like help choosing?"
      placeholder="I want to start learning web development and understand which program fits a beginner."
      requiresAuth
    />
  );
}
