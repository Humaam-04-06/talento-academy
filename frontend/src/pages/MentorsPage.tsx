import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { MentorCard } from '@/components/ui/MentorCard';
import { PageHero } from '@/components/ui/PageHero';
import { Skeleton } from '@/components/ui/Skeleton';
import { useMentors } from '@/hooks/useCatalogue';

export function MentorsPage() {
  const mentorsQuery = useMentors();
  const published = mentorsQuery.data ?? [];

  return (
    <div>
      <PageHero
        eyebrow="Mentors"
        title="Guidance from published mentor profiles"
        description="Approved public mentor profiles appear here after they are published. Private teacher account data is not shown."
      />
      <Container className="py-12 md:py-16">
        {mentorsQuery.isLoading ? <Skeleton className="h-56" /> : null}
        {mentorsQuery.isError ? (
          <ErrorState
            title="Mentor profiles unavailable"
            description="Mentor information could not be loaded from the academy server."
            onRetry={() => {
              void mentorsQuery.refetch();
            }}
          />
        ) : null}
        {!mentorsQuery.isLoading && !mentorsQuery.isError && published.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {published.map((mentor) => (
              <MentorCard key={mentor.id} mentor={mentor} />
            ))}
          </div>
        ) : null}
        {!mentorsQuery.isLoading && !mentorsQuery.isError && published.length === 0 ? (
          <EmptyState
            title="No published mentors yet"
            description="Mentor profiles will appear here after Talento Academy publishes them."
          />
        ) : null}
      </Container>
    </div>
  );
}
