import { AiWorkspace } from '@/components/ui/AiWorkspace';

export function AcademyAssistantPage() {
  return (
    <AiWorkspace
      eyebrow="AI feature"
      title="Academy Assistant"
      description="Ask a question about Talento Academy. Answers appear only when the assistant service is available."
      endpoint="/api/ai/academy-assistant"
      promptLabel="What would you like to know?"
      placeholder="How does student registration work at Talento Academy?"
    />
  );
}
