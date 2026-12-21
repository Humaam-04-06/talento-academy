import { Link } from 'react-router-dom';
import { ChatWorkspace } from '@/components/ai/ChatWorkspace';
import { Container } from '@/components/ui/Container';
import { PageHero } from '@/components/ui/PageHero';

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

export function CourseAdvisorPage() {
  return (
    <div>
      <PageHero
        eyebrow="Course Advisor"
        title="Chat through courses and your learning path"
        description="Ask about a goal, compare published programs, and get a structured next-step roadmap in one conversation."
      />
      <Container className="py-10 md:py-14">
        <ChatWorkspace
          storageKey="talento.chat.course-advisor"
          title="Course Advisor"
          description="Recommendations use published academy courses that are currently open for admission."
          endpoint="/api/ai/course-advisor"
          placeholder="I want to start web development and need a beginner learning path."
          requiresAuth
          minLength={4}
          getReply={(data) => (typeof data.reply === 'string' ? data.reply : 'I can help you compare the currently published courses.')}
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
              <div className="grid gap-4">
                {recommendations.length > 0 ? (
                  <section className="rounded-[22px] border border-line bg-charcoal p-4">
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
                  <section className="rounded-[22px] border border-line bg-charcoal p-4">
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
    </div>
  );
}
