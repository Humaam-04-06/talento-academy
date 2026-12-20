import { AiWorkspace } from '@/components/ui/AiWorkspace';

export function AcademyAssistantPage() {
  return (
    <AiWorkspace
      eyebrow="AI feature"
      title="Academy Assistant"
      description="The personal academy assistant is available after student login and uses only the signed-in student's authorized context."
      endpoint="/api/ai/academy-assistant"
      promptLabel="What would you like to know?"
      placeholder="How does student registration work at Talento Academy?"
      requiresAuth
    />
  );
}
