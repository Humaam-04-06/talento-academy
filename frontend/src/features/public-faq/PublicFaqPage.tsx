import { AiWorkspace } from '@/components/ui/AiWorkspace';

export function PublicFaqPage() {
  return (
    <AiWorkspace
      eyebrow="Public assistant"
      title="Academy FAQ"
      description="Ask about published courses, workshops, mentors, and approved public academy information. This assistant does not use private student or teacher records."
      endpoint="/api/ai/public-faq"
      promptLabel="What would you like to know?"
      placeholder="How do I apply for a published course?"
      minLength={1}
    />
  );
}
