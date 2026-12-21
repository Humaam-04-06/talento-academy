import { ChatWorkspace } from '@/components/ai/ChatWorkspace';
import { PageHeader } from '@/components/dashboard/PageHeader';

export function AcademyAssistantPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Student"
        title="Academy Assistant"
        description="Ask about your courses, admissions, assignments, and approved academy knowledge."
      />
      <ChatWorkspace
        storageKey="talento.chat.academy-assistant"
        title="Academy Assistant"
        description="Answers stay limited to your authorized student context."
        endpoint="/api/ai/academy-assistant"
        placeholder="How does admission approval work for my application?"
        requiresAuth
        minLength={4}
        getReply={(data) => (typeof data.answer === 'string' ? data.answer : 'I could not find an approved academy source for that question.')}
      />
    </div>
  );
}
