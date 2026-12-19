import { motion } from 'framer-motion';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { fadeUp, transitionSlow } from '@/utils/motion';

interface PlaceholderPageProps {
  eyebrow: string;
  title: string;
  description: string;
}

export function PlaceholderPage({ eyebrow, title, description }: PlaceholderPageProps) {
  const reduced = usePrefersReducedMotion();

  return (
    <Container className="py-16 md:py-24">
      <motion.div
        initial={reduced ? false : 'hidden'}
        animate="show"
        variants={fadeUp}
        transition={transitionSlow}
      >
        <SectionHeading eyebrow={eyebrow} title={title} description={description} />
        <EmptyState
          title="Page foundation ready"
          description="This route is wired and styled. Full page content is scheduled for the next frontend workday."
        />
      </motion.div>
    </Container>
  );
}
