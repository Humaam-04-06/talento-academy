import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { PageHero } from '@/components/ui/PageHero';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCourse } from '@/hooks/useCatalogue';

export function CourseDetailPage() {
  const { id } = useParams();
  const courseQuery = useCourse(id);
  const course = courseQuery.data;
  const publicCurriculum = course?.publicCurriculum ?? [];

  if (courseQuery.isLoading) {
    return (
      <Container className="py-16">
        <Skeleton className="h-64" />
      </Container>
    );
  }

  if (courseQuery.isError) {
    return (
      <Container className="py-16">
        <ErrorState
          title="Course unavailable"
          description="This course could not be loaded from the academy catalogue."
          onRetry={() => {
            void courseQuery.refetch();
          }}
        />
      </Container>
    );
  }

  if (!course) {
    return (
      <Container className="py-16">
        <EmptyState
          title="Course not found"
          description="The requested course is not available in the published catalogue."
          action={
            <Link to="/courses" className="text-lime">
              Back to courses
            </Link>
          }
        />
      </Container>
    );
  }

  return (
    <div>
      <PageHero
        eyebrow={course.category}
        title={course.title}
        description={course.description}
        action={
          <div className="flex flex-wrap gap-2">
            <Badge tone="mint">{course.category}</Badge>
            <Badge tone="neutral">{course.level}</Badge>
            {course.admissionOpen === false ? <Badge tone="neutral">Admission closed</Badge> : null}
          </div>
        }
      />
      <Container className="grid gap-8 py-12 lg:grid-cols-[1.4fr_0.6fr] md:py-16">
        <div className="grid gap-6">
          {course.thumbnail ? (
            <img src={course.thumbnail} alt={`${course.title} thumbnail`} className="h-64 w-full rounded-[28px] object-cover" />
          ) : null}
          <section className="rounded-[28px] border border-line bg-charcoal p-6">
            <h2 className="font-display text-2xl">Overview</h2>
            <p className="mt-3 text-muted">{course.description}</p>
            <p className="mt-4 text-sm text-mint">Duration: {course.duration}</p>
          </section>
          <section className="rounded-[28px] border border-line bg-charcoal p-6">
            <h2 className="font-display text-2xl">Learning outcomes</h2>
            {course.outcomes.length > 0 ? (
              <ul className="mt-4 grid gap-2 text-muted">
                {course.outcomes.map((outcome) => (
                  <li key={outcome}>• {outcome}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-muted">Outcomes will appear when they are published for this course.</p>
            )}
          </section>
          <section className="rounded-[28px] border border-line bg-charcoal p-6">
            <h2 className="font-display text-2xl">Prerequisites</h2>
            {course.prerequisites.length > 0 ? (
              <ul className="mt-4 grid gap-2 text-muted">
                {course.prerequisites.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-muted">No prerequisites have been published for this course.</p>
            )}
          </section>
          <section className="rounded-[28px] border border-line bg-charcoal p-6">
            <h2 className="font-display text-2xl">Public curriculum</h2>
            {publicCurriculum.length > 0 ? (
              <ol className="mt-4 grid gap-4 text-muted">
                {publicCurriculum.map((module) => (
                  <li key={`${module.order}-${module.title}`}>
                    <p className="font-semibold text-warm">
                      {module.order}. {module.title}
                    </p>
                    {module.topics && module.topics.length > 0 ? (
                      <ul className="mt-2 grid gap-1 pl-4">
                        {module.topics.map((topic) => (
                          <li key={`${topic.order}-${topic.title}`}>
                            {topic.title}
                            {topic.lessons && topic.lessons.length > 0
                              ? ` · ${topic.lessons.map((lesson) => lesson.title).join(', ')}`
                              : ''}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 text-muted">
                Public modules will appear here after Admin marks curriculum sections as public.
              </p>
            )}
          </section>
        </div>
        <aside className="h-fit rounded-[28px] border border-line bg-olive p-6">
          <h2 className="font-display text-2xl">Next step</h2>
          <p className="mt-3 text-sm text-muted">Register as a student or send an inquiry about this program.</p>
          <div className="mt-6 grid gap-3">
            <Link
              to={`/register?courseId=${course.id}`}
              className="inline-flex h-12 items-center justify-center rounded-full bg-lime font-semibold text-matte"
            >
              Register / Apply
            </Link>
            <Link to="/inquiry" className="inline-flex h-12 items-center justify-center rounded-full border border-line font-semibold">
              Send an inquiry
            </Link>
          </div>
        </aside>
      </Container>
    </div>
  );
}
