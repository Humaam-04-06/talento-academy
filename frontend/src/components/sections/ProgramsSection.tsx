import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { CourseCard } from '@/components/ui/CourseCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCourses } from '@/hooks/useCatalogue';

export function ProgramsSection() {
  const coursesQuery = useCourses();
  const published = coursesQuery.data ?? [];

  return (
    <section className="py-20">
      <Container>
        <SectionHeading
          eyebrow="Learning programs"
          title="Explore learning programs"
          description="Browse published academy courses when they are available from the official catalogue."
          action={
            <Link to="/courses" className="text-sm font-semibold text-lime hover:text-mint">
              View all courses
            </Link>
          }
        />
        {coursesQuery.isLoading ? (
          <div className="grid gap-5 md:grid-cols-3">
            <Skeleton className="h-80" />
            <Skeleton className="h-80" />
            <Skeleton className="h-80" />
          </div>
        ) : null}
        {coursesQuery.isError ? (
          <ErrorState
            title="Course catalogue unavailable"
            description="Published courses could not be loaded from the academy server."
            onRetry={() => {
              void coursesQuery.refetch();
            }}
          />
        ) : null}
        {!coursesQuery.isLoading && !coursesQuery.isError && published.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {published.slice(0, 3).map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : null}
        {!coursesQuery.isLoading && !coursesQuery.isError && published.length === 0 ? (
          <EmptyState
            title="No published courses yet"
            description="Official course listings will appear here after they are published by Talento Academy."
          />
        ) : null}
      </Container>
    </section>
  );
}
