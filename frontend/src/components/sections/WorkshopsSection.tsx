import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Skeleton } from '@/components/ui/Skeleton';
import { WorkshopCard } from '@/components/ui/WorkshopCard';
import { useWorkshops } from '@/hooks/useCatalogue';

export function WorkshopsSection() {
  const workshopsQuery = useWorkshops();
  const published = workshopsQuery.data ?? [];
  const [featured, ...rest] = published;

  return (
    <section className="bg-surface py-20 text-ink">
      <Container>
        <SectionHeading
          tone="light"
          eyebrow="Workshops"
          title="Learning experiences beyond the classroom."
          description="Each published workshop lists the topic, format, mentor, date, and class time so you can decide quickly."
          action={
            <Link to="/workshops" className="text-sm font-semibold text-ink hover:text-stone">
              View workshops
            </Link>
          }
        />
        {workshopsQuery.isLoading ? (
          <div className="grid gap-5">
            <Skeleton className="h-72" />
            <div className="grid gap-5 md:grid-cols-2">
              <Skeleton className="h-64" />
              <Skeleton className="h-64" />
            </div>
          </div>
        ) : null}
        {workshopsQuery.isError ? (
          <div className="mb-8">
            <ErrorState
              title="Workshop catalogue unavailable"
              description="Published workshops could not be loaded from the academy server."
              onRetry={() => {
                void workshopsQuery.refetch();
              }}
            />
          </div>
        ) : null}
        {!workshopsQuery.isLoading && !workshopsQuery.isError && featured ? (
          <div className="grid gap-5">
            <WorkshopCard workshop={featured} featured />
            {rest.length > 0 ? (
              <div className="grid gap-5 md:grid-cols-2">
                {rest.map((workshop) => (
                  <WorkshopCard key={workshop.id} workshop={workshop} />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-[28px] border border-black/8 bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone">What you get</p>
                  <p className="mt-3 font-display text-2xl text-ink">A focused live session</p>
                  <p className="mt-2 text-sm text-stone">Topic, walkthrough, and time to ask questions with the mentor.</p>
                </div>
                <div className="rounded-[28px] border border-black/8 bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone">Who it is for</p>
                  <p className="mt-3 font-display text-2xl text-ink">Learners who want practice</p>
                  <p className="mt-2 text-sm text-stone">Workshops sit beside full courses and give a shorter, practical format.</p>
                </div>
                <div className="rounded-[28px] border border-black/8 bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone">How to join</p>
                  <p className="mt-3 font-display text-2xl text-ink">Check the published schedule</p>
                  <p className="mt-2 text-sm text-stone">Use the workshop page or send an inquiry if you need the next session details.</p>
                </div>
              </div>
            )}
          </div>
        ) : null}
        {!workshopsQuery.isLoading && !workshopsQuery.isError && published.length === 0 ? (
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
        ) : null}
      </Container>
    </section>
  );
}
