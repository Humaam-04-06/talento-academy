import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { PageHero } from '@/components/ui/PageHero';
import { Skeleton } from '@/components/ui/Skeleton';
import { WorkshopCard } from '@/components/ui/WorkshopCard';
import { useWorkshops } from '@/hooks/useCatalogue';

export function WorkshopsPage() {
  const workshopsQuery = useWorkshops();
  const published = workshopsQuery.data ?? [];

  return (
    <div>
      <PageHero
        eyebrow="Workshops"
        title="Learning experiences"
        description="Published workshops include topic, format, and schedule details when the academy has released them."
      />
      <Container className="py-12 md:py-16">
        {workshopsQuery.isLoading ? (
          <div className="grid gap-5 md:grid-cols-2">
            <Skeleton className="h-56" />
            <Skeleton className="h-56" />
          </div>
        ) : null}
        {workshopsQuery.isError ? (
          <ErrorState
            title="Workshop catalogue unavailable"
            description="Published workshops could not be loaded from the academy server."
            onRetry={() => {
              void workshopsQuery.refetch();
            }}
          />
        ) : null}
        {!workshopsQuery.isLoading && !workshopsQuery.isError && published.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {published.map((workshop) => (
              <WorkshopCard key={workshop.id} workshop={workshop} />
            ))}
          </div>
        ) : null}
        {!workshopsQuery.isLoading && !workshopsQuery.isError && published.length === 0 ? (
          <EmptyState
            title="No published workshops yet"
            description="When workshops are published, they will be listed here."
            action={
              <Link to="/inquiry" className="text-sm font-semibold text-lime">
                Send an inquiry
              </Link>
            }
          />
        ) : null}
      </Container>
    </div>
  );
}
