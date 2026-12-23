import { Link } from 'react-router-dom';
import { ChatWorkspace } from '@/components/ai/ChatWorkspace';
import { Container } from '@/components/ui/Container';

interface Recommendation {
  title?: string;
  officialPath?: string;
  reasons?: string[];
  suitabilityScore?: number;
}

interface LearningPathPhase {
  order?: number;
  title?: string;
  description?: string;
  estimatedDuration?: string;
  objectives?: string[];
}

const SUGGESTIONS = [
  'Hi, I want help choosing a course.',
  'Which beginner course is open for admission?',
  'Compare the published courses for web development.',
  'Build a learning path for a complete beginner.',
];

export function CourseAdvisorPage() {
  return (
    <Container className="py-4 pb-24 sm:py-8 md:py-10">
      <ChatWorkspace
        storageKey="talento.chat.course-advisor"
        title="Course Advisor"
        description="Chat normally, then ask about published courses when you want recommendations."
        endpoint="/api/ai/course-advisor"
        placeholder="Ask about a course, or just say hello..."
        minLength={1}
        suggestions={SUGGESTIONS}
        welcomeTitle="Course Advisor"
        welcomeDescription="Talk normally. I help with academy courses, and I go into detail when you ask more about a program."
        getReply={(data) => (typeof data.reply === 'string' ? data.reply : 'I can help you with academy courses whenever you are ready.')}
        renderExtras={(data) => {
          const recommendations = Array.isArray(data.recommendations) ? (data.recommendations as Recommendation[]) : [];
          const learningPath =
            data.learningPath && typeof data.learningPath === 'object'
              ? (data.learningPath as { learningGoal?: string; estimatedDuration?: string; phases?: LearningPathPhase[] })
              : null;
          const followUps = Array.isArray(data.followUpQuestions) ? (data.followUpQuestions as string[]) : [];

          if (recommendations.length === 0 && !learningPath && followUps.length === 0) {
            return null;
          }

          return (
            <div className="grid w-full max-w-full gap-4 sm:ml-12 sm:max-w-[80%]">
              {recommendations.length > 0 ? (
                <section className="rounded-[22px] border border-line bg-olive/40 p-4">
                  <h3 className="font-display text-xl">Recommended courses</h3>
                  <div className="mt-3 grid gap-3">
                    {recommendations.map((item) => (
                      <div key={`${item.title}-${item.officialPath}`} className="rounded-2xl border border-line px-4 py-3">
                        <p className="font-semibold">{item.title}</p>
                        {item.reasons?.length ? <p className="mt-1 text-sm text-muted">{item.reasons.join(' · ')}</p> : null}
                        {item.officialPath ? (
                          <Link to={item.officialPath} className="mt-2 inline-block text-sm text-lime">
                            View course
                          </Link>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
              {learningPath?.phases?.length ? (
                <section className="rounded-[22px] border border-line bg-olive/40 p-4">
                  <h3 className="font-display text-xl">Learning path</h3>
                  <p className="mt-1 text-sm text-muted">
                    {learningPath.learningGoal} · {learningPath.estimatedDuration}
                  </p>
                  <ol className="mt-4 grid gap-3">
                    {learningPath.phases.map((phase, index) => (
                      <li key={`${phase.title}-${index}`} className="rounded-2xl border border-line px-4 py-3">
                        <p className="font-semibold">
                          {phase.order ?? index + 1}. {phase.title}
                        </p>
                        <p className="mt-1 text-sm text-muted">{phase.description}</p>
                        {phase.objectives?.length ? (
                          <ul className="mt-2 list-disc pl-5 text-sm text-warm">
                            {phase.objectives.map((objective) => (
                              <li key={objective}>{objective}</li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}
              {followUps.length > 0 ? (
                <p className="text-sm text-muted">You can continue with: {followUps.join(' · ')}</p>
              ) : null}
            </div>
          );
        }}
      />
    </Container>
  );
}
