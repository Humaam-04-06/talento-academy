import { useMemo, useState } from 'react';
import { Container } from '@/components/ui/Container';
import { CourseCard } from '@/components/ui/CourseCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { PageHero } from '@/components/ui/PageHero';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCourses } from '@/hooks/useCatalogue';
import { cn } from '@/utils/cn';

export function CoursesPage() {
  const coursesQuery = useCourses();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const published = coursesQuery.data ?? [];

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(published.map((course) => course.category)))],
    [published]
  );

  const filtered = published.filter((course) => {
    const matchesQuery = `${course.title} ${course.description}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === 'all' || course.category === category;
    return matchesQuery && matchesCategory;
  });

  return (
    <div>
      <PageHero
        eyebrow="Catalogue"
        title="Learning programs"
        description="Browse published academy courses and whether admission is currently listed as open."
      />
      <Container className="py-12 md:py-16">
        <div className="mb-8 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <Input
            label="Search courses"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title or topic"
          />
          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={cn(
                  'rounded-full border px-4 py-2 text-sm capitalize',
                  category === item ? 'border-lime bg-lime text-matte' : 'border-line text-warm'
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {coursesQuery.isLoading ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <Skeleton className="h-80" />
            <Skeleton className="h-80" />
            <Skeleton className="h-80" />
          </div>
        ) : null}

        {coursesQuery.isError ? (
          <ErrorState
            title="Published courses could not be loaded"
            description="The course catalogue API is unavailable right now. No unofficial listings are shown."
            onRetry={() => {
              void coursesQuery.refetch();
            }}
          />
        ) : null}

        {!coursesQuery.isLoading && !coursesQuery.isError && published.length === 0 ? (
          <EmptyState
            title="No published courses yet"
            description="Official course listings will appear here after Talento Academy publishes them."
          />
        ) : null}

        {!coursesQuery.isLoading && !coursesQuery.isError && published.length > 0 && filtered.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : null}

        {!coursesQuery.isLoading && !coursesQuery.isError && published.length > 0 && filtered.length === 0 ? (
          <EmptyState title="No matching courses" description="Try a different search term or category." />
        ) : null}
      </Container>
    </div>
  );
}
