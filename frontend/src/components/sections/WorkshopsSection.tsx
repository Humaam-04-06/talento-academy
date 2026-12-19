import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Skeleton } from '@/components/ui/Skeleton';
import { WorkshopCard } from '@/components/ui/WorkshopCard';
import { DEMO_NOTICE, demoWorkshops } from '@/data/demoContent';
import { useWorkshops } from '@/hooks/useCatalogue';

export function WorkshopsSection() {
  const workshopsQuery = useWorkshops();
  const published = workshopsQuery.data ?? [];

  return (
    <section className="bg-surface py-20 text-ink">
      <Container>
        <SectionHeading
          tone="light"
          eyebrow="Workshops"
          title="Learning experiences beyond the classroom."
          description="Published workshops will appear here with topic, format, and schedule details."
          action={
            <Link to="/workshops" className="text-sm font-semibold text-ink hover:text-stone">
              View workshops
            </Link>
          }
        />
        {workshopsQuery.isLoading ? (
          <div className="grid gap-5 md:grid-cols-2">
            <Skeleton className="h-56" />
            <Skeleton className="h-56" />
          </div>
        ) : null}
        {workshopsQuery.isError ? (
          <div className="mb-8">
            <ErrorState
              title="Workshop catalogue unavailable"
              description="Published workshops could not be loaded from the academy server."
              onRetry={() => workshopsQuery.refetch()}
            />
          </div>
        ) : null}
        {!workshopsQuery.isLoading && published.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {published.map((workshop) => (
              <WorkshopCard key={workshop.id} workshop={workshop} />
            ))}
          </div>
        ) : null}
        {!workshopsQuery.isLoading && published.length === 0 ? (
          <div className="grid gap-6">
            <EmptyState
              title="No published workshops yet"
              description="When Talento Academy publishes workshops, they will be listed here."
              action={
                <Link
                  to="/inquiry"
                  className="inline-flex h-11 items-center rounded-full bg-matte px-5 text-sm font-semibold text-warm"
                >
                  Ask about upcoming sessions
                </Link>
              }
            />
            <p className="text-sm text-stone">{DEMO_NOTICE}</p>
            <div className="grid gap-5 md:grid-cols-2">
              {demoWorkshops.map((workshop) => (
                <WorkshopCard key={workshop.id} workshop={workshop} />
              ))}
            </div>
          </div>
        ) : null}
      </Container>
    </section>
  );
}
