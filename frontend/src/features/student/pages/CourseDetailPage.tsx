import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchMyStudentCourse } from '@/services/enrollmentApi';
import { formatClassDays } from '@/data/classDays';
import { formatDate } from '@/utils/datetime';
import { batchStatusLabel, studentCourseStatusLabel } from '@/utils/statusLabels';

export function StudentCourseDetailPage() {
  const { courseId } = useParams();
  const { token } = useAuth();
  const courseQuery = useQuery({
    queryKey: ['student-course', courseId],
    queryFn: () => fetchMyStudentCourse(courseId ?? '', token),
    enabled: Boolean(courseId),
  });

  if (courseQuery.isLoading) return <Skeleton className="h-64" />;
  if (courseQuery.isError || !courseQuery.data) {
    return (
      <ErrorState
        title="Course unavailable"
        description="This course is shown only if it belongs to your application or enrollment."
        onRetry={() => {
          void courseQuery.refetch();
        }}
      />
    );
  }

  const { course, enrollment, application, modules = [], lessons = [], materials = [] } = courseQuery.data;
  const batch = enrollment && typeof enrollment.batch === 'object' ? enrollment.batch : undefined;
  const status = enrollment?.status ?? application?.status ?? 'PENDING';

  return (
    <div>
      <PageHeader
        eyebrow="Student course"
        title={course.title}
        description={course.description}
        action={
          <Link to="/student/courses" className="text-sm text-lime">
            Back to my courses
          </Link>
        }
      />
      <div className="mb-6 flex flex-wrap gap-2">
        <Badge>{studentCourseStatusLabel(status)}</Badge>
        {course.category ? <Badge tone="mint">{course.category}</Badge> : null}
        {course.level ? <Badge tone="neutral">{course.level}</Badge> : null}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-[28px] border border-line bg-charcoal p-6">
          <h2 className="font-display text-2xl">Course details</h2>
          <dl className="mt-4 grid gap-2 text-sm text-muted">
            <div>Duration: {course.duration ?? '—'}</div>
            <div>Batch: {batch?.name ?? 'Not assigned yet'}</div>
            <div>Batch status: {batchStatusLabel(batch?.status)}</div>
            <div>Start: {formatDate(batch?.schedule?.startDate)}</div>
            <div>End: {formatDate(batch?.schedule?.endDate)}</div>
            <div>Class time: {batch?.schedule?.timeSlot || '—'}</div>
            <div>Class days: {formatClassDays(batch?.schedule?.days)}</div>
            <div>Admission last date: {formatDate(course.admissionDeadline)}</div>
          </dl>
        </section>
        <section className="rounded-[28px] border border-line bg-charcoal p-6">
          <h2 className="font-display text-2xl">Learning outcomes</h2>
          <ul className="mt-4 grid gap-2 text-sm text-muted">
            {(course.outcomes ?? []).length > 0
              ? course.outcomes?.map((outcome) => <li key={outcome}>• {outcome}</li>)
              : <li>Outcomes will appear when the curriculum is published.</li>}
          </ul>
        </section>
      </div>
      <section className="mt-4 rounded-[28px] border border-line bg-charcoal p-6">
        <h2 className="font-display text-2xl">Curriculum</h2>
        <div className="mt-4 grid gap-4">
          {modules.length === 0 ? <p className="text-sm text-muted">Curriculum has not been published yet.</p> : null}
          {modules.map((module) => {
            const moduleLessons = lessons.filter((lesson) => String(lesson.module) === String(module._id));
            return (
              <article key={module._id ?? module.title} className="rounded-2xl border border-line p-4">
                <h3 className="font-semibold">{module.title}</h3>
                {module.description ? <p className="mt-2 text-sm text-muted">{module.description}</p> : null}
                <ul className="mt-3 grid gap-2 text-sm text-muted">
                  {moduleLessons.map((lesson) => (
                    <li key={lesson._id ?? lesson.title}>
                      {lesson.title}
                      {materials
                        .filter((material) => String(material.lesson) === String(lesson._id))
                        .map((material) => (
                          <a key={material._id ?? material.url} href={material.url} className="ml-2 text-lime" target="_blank" rel="noreferrer">
                            {material.title}
                          </a>
                        ))}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
