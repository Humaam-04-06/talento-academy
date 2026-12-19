import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { MentorCard } from '@/components/ui/MentorCard';
import { PageHero } from '@/components/ui/PageHero';
import { Skeleton } from '@/components/ui/Skeleton';
import { DEMO_NOTICE, demoMentors } from '@/data/demoContent';
import { useMentors } from '@/hooks/useCatalogue';

export function MentorsPage() {
  const mentorsQuery = useMentors();
  const published = mentorsQuery.data ?? [];

  return (
    <div>
      <PageHero
        eyebrow="Mentors"
        title="Guidance from published mentor profiles"
        description="Official mentor information will appear here after it is published. Demo profiles are labeled and are not academy staff listings."
      />
      <Container className="py-12 md:py-16">
        {mentorsQuery.isLoading ? <Skeleton className="h-56" /> : null}
        {mentorsQuery.isError ? (
          <div className="mb-8">
            <ErrorState
              title="Mentor profiles unavailable"
              description="Mentor information could not be loaded from the academy server."
              onRetry={() => mentorsQuery.refetch()}
            />
          </div>
        ) : null}
        {!mentorsQuery.isLoading && published.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {published.map((mentor) => (
              <MentorCard key={mentor.id} mentor={mentor} />
            ))}
          </div>
        ) : null}
        {!mentorsQuery.isLoading && published.length === 0 ? (
          <div className="grid gap-6">
            <EmptyState
              title="No published mentors yet"
              description="Mentor profiles will appear here after Talento Academy publishes them."
            />
            <p className="text-sm text-muted">{DEMO_NOTICE}</p>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {demoMentors.map((mentor) => (
                <MentorCard key={mentor.id} mentor={mentor} />
              ))}
            </div>
          </div>
        ) : null}
      </Container>
    </div>
  );
}
