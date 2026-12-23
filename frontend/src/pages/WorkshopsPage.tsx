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
        description="Published workshops include the topic, mentor, format, and schedule after the academy releases them."
      />
      <Container className="py-12 md:py-16">
        {workshopsQuery.isLoading ? (
          <div className="grid gap-5">
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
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
          <div className="grid gap-5">
            {published.map((workshop, index) => (
              <WorkshopCard key={workshop.id} workshop={workshop} featured={index === 0} />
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
