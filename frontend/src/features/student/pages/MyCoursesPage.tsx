import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchMyAdmissions } from '@/services/admissionApi';
import { fetchMyEnrollments } from '@/services/enrollmentApi';
import { formatDateTime } from '@/utils/datetime';
import { studentCourseStatusLabel } from '@/utils/statusLabels';

interface CourseCard {
  id: string;
  title: string;
  category?: string;
  duration?: string;
  batch?: string;
  startDate?: string;
  status: string;
}

export function StudentCoursesPage() {
  const { token } = useAuth();
  const enrollmentsQuery = useQuery({
    queryKey: ['student-enrollments'],
    queryFn: () => fetchMyEnrollments(token),
  });
  const admissionsQuery = useQuery({
    queryKey: ['admission-me'],
    queryFn: () => fetchMyAdmissions(token),
  });

  const enrolledCourseIds = new Set(
    (enrollmentsQuery.data ?? []).map((item) => (typeof item.course === 'object' ? item.course?._id ?? '' : String(item.course ?? '')))
  );

  const cards: CourseCard[] = [
    ...(enrollmentsQuery.data ?? []).map((enrollment) => {
      const course = typeof enrollment.course === 'object' ? enrollment.course : undefined;
      const batch = typeof enrollment.batch === 'object' ? enrollment.batch : undefined;
      return {
        id: course?._id ?? String(enrollment.course ?? ''),
        title: course?.title ?? 'Course',
        category: course?.category,
        duration: course?.duration,
        batch: batch?.name,
        startDate: batch?.schedule?.startDate,
        status: enrollment.status,
      };
    }),
    ...(admissionsQuery.data ?? [])
      .filter((application) => {
        const courseId = typeof application.course === 'object' ? application.course?._id : String(application.course ?? '');
        return courseId && !enrolledCourseIds.has(courseId);
      })
      .map((application) => ({
        id: typeof application.course === 'object' ? application.course?._id ?? '' : String(application.course ?? ''),
        title: typeof application.course === 'object' ? application.course?.title ?? 'Course' : 'Course',
        status: application.status,
      })),
  ].filter((card) => card.id);

  return (
    <div>
      <PageHeader
        eyebrow="Student"
        title="My Courses"
        description="Each course appears as a card with pending, in progress, or completed status. Open a card for full course details."
      />
      {enrollmentsQuery.isLoading || admissionsQuery.isLoading ? <Skeleton className="h-40" /> : null}
      {enrollmentsQuery.isError || admissionsQuery.isError ? (
        <ErrorState
          title="Courses could not be loaded"
          description="Course cards appear only after the academy server returns them."
          onRetry={() => {
            void enrollmentsQuery.refetch();
            void admissionsQuery.refetch();
          }}
        />
      ) : null}
      {!enrollmentsQuery.isLoading && cards.length === 0 ? (
        <EmptyState title="No courses yet" description="Applied and enrolled courses will appear here as cards." />
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={`${card.id}-${card.status}`}
            to={`/student/courses/${card.id}`}
            className="rounded-[28px] border border-line bg-charcoal p-5 transition hover:border-lime/50"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-mint">{card.category ?? 'Course'}</p>
              <Badge tone={card.status === 'COMPLETED' ? 'mint' : card.status === 'ACTIVE' ? 'lime' : 'neutral'}>
                {studentCourseStatusLabel(card.status)}
              </Badge>
            </div>
            <h2 className="mt-4 font-display text-2xl">{card.title}</h2>
            <p className="mt-3 text-sm text-muted">
              {card.duration ?? 'Duration pending'}
              {card.batch ? ` · ${card.batch}` : ''}
            </p>
            <p className="mt-2 text-sm text-muted">Starts {formatDateTime(card.startDate)}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
