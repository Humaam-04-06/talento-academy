import { BookOpen, Compass, MessageSquareText, Users } from 'lucide-react';
import { useMemo } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { MentorCard } from '@/components/ui/MentorCard';
import { PageHero } from '@/components/ui/PageHero';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Skeleton } from '@/components/ui/Skeleton';
import { SlideFillLink } from '@/components/ui/SlideFill';
import { TinctureButton } from '@/components/ui/TinctureButton';
import { useMentors } from '@/hooks/useCatalogue';
import type { Mentor } from '@/types/catalogue';

function mentorCategory(mentor: Mentor): string {
  const skills = mentor.expertise.map((item) => item.toLowerCase());
  if (skills.some((item) => /(ai|rag|machine|ml|gemini|llm)/.test(item))) return 'Applied AI';
  if (skills.some((item) => /(react|node|typescript|javascript|web|frontend|backend)/.test(item))) return 'Web Development';
  if (skills.some((item) => /(cloud|devops|aws|docker)/.test(item))) return 'Cloud & DevOps';
  if (skills.some((item) => /(design|ui|ux)/.test(item))) return 'Design';
  return mentor.expertise[0] || 'General mentoring';
}

const mentoringPoints = [
  {
    icon: Users,
    title: 'Guided practice',
    copy: 'Mentors help students stay with a skill long enough to practice it, explain it, and finish useful work.',
  },
  {
    icon: Compass,
    title: 'Clear next step',
    copy: 'A mentor profile shows the track, availability, and specialties so a student can choose support that matches the course.',
  },
  {
    icon: BookOpen,
    title: 'Course-linked teaching',
    copy: 'Mentoring sits beside published courses and workshops, so learning stays connected to the academy catalogue.',
  },
  {
    icon: MessageSquareText,
    title: 'Questions with context',
    copy: 'Students can read each mentor profile first, then use courses, workshops, or an inquiry if they need academy help.',
  },
];

const mentoringJourney = [
  {
    step: '01',
    title: 'Read the track',
    copy: 'Start with the specialty that matches the skill you want to learn, such as web, AI, cloud, or design.',
  },
  {
    step: '02',
    title: 'Review the mentor',
    copy: 'Each published profile lists bio, availability, and the skills the mentor teaches.',
  },
  {
    step: '03',
    title: 'Continue the program',
    copy: 'Use the matching course or workshop, then keep practicing with the academy dashboard tools.',
  },
];

export function MentorsPage() {
  const mentorsQuery = useMentors();
  const published = mentorsQuery.data ?? [];

  const grouped = useMemo(() => {
    const groups = new Map<string, Mentor[]>();
    for (const mentor of published) {
      const category = mentorCategory(mentor);
      const list = groups.get(category) ?? [];
      list.push(mentor);
      groups.set(category, list);
    }
    return Array.from(groups.entries());
  }, [published]);

  return (
    <div>
      <PageHero
        eyebrow="Mentors"
        title="Learn with mentors who keep the path practical."
        description="Mentors support academy courses with specialty guidance, practice, and a clearer next step. Read how mentoring works, then browse published profiles by track."
        action={
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <TinctureButton
              label="View mentor profiles"
              href="#mentor-profiles"
              size="lg"
              width={1360}
              className="w-[300px]"
            />
            <SlideFillLink to="/courses" variant="outline" size="lg">
              Explore courses
            </SlideFillLink>
          </div>
        }
      />

      <section className="bg-surface py-16 text-ink md:py-20">
        <Container>
          <Reveal>
            <SectionHeading
              tone="light"
              eyebrow="Why mentors matter"
              title="A mentor turns a course into guided practice."
              description="Talento Academy uses mentors so students can learn a skill with structure, ask better questions, and keep moving after each topic."
            />
          </Reveal>
          <div className="grid gap-4 md:grid-cols-2">
            {mentoringPoints.map((item, index) => (
              <Reveal key={item.title} delay={index * 0.05}>
                <article className="h-full rounded-[28px] border border-black/8 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(16,17,15,0.08)]">
                  <item.icon className="h-6 w-6 text-ink" aria-hidden="true" />
                  <h2 className="mt-4 font-display text-2xl">{item.title}</h2>
                  <p className="mt-3 text-stone">{item.copy}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-olive/40 py-16 md:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <Reveal>
            <SectionHeading
              eyebrow="How mentoring works"
              title="From specialty to a published profile."
              description="The mentors page is organised so a student can understand the support model first, then open the profiles that belong to each track."
            />
          </Reveal>
          <div className="grid gap-3">
            {mentoringJourney.map((item, index) => (
              <Reveal key={item.step} delay={index * 0.06}>
                <article className="rounded-[24px] border border-line bg-charcoal p-5">
                  <div className="flex items-start gap-4">
                    <span className="font-display text-2xl text-lime">{item.step}</span>
                    <div>
                      <h3 className="font-display text-2xl">{item.title}</h3>
                      <p className="mt-2 text-sm text-muted">{item.copy}</p>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section id="mentor-profiles" className="py-16 md:py-20">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Published mentors"
              title="Meet the mentors behind each academy track."
              description="Profiles appear here after Talento Academy publishes them. Each card shows the mentor’s track, bio, availability, and specialties."
            />
          </Reveal>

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
            <div className="grid gap-10">
              {grouped.map(([category, mentors]) => (
                <section key={category} className="grid gap-5">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-lime">{category}</p>
                      <h2 className="mt-2 font-display text-3xl">{category} mentors</h2>
                    </div>
                    <Badge tone="mint">{mentors.length} published</Badge>
                  </div>
                  {mentors.map((mentor) => (
                    <MentorCard key={mentor.id} mentor={mentor} category={category} />
                  ))}
                </section>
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
      </section>
    </div>
  );
}
