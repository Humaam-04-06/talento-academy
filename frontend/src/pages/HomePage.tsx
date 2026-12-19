import { AiShowcaseSection } from '@/components/sections/AiShowcaseSection';
import { FinalCtaSection } from '@/components/sections/FinalCtaSection';
import { HeroSection } from '@/components/sections/HeroSection';
import { IntroSection } from '@/components/sections/IntroSection';
import { JourneySection } from '@/components/sections/JourneySection';
import { ProgramsSection } from '@/components/sections/ProgramsSection';
import { WhySection } from '@/components/sections/WhySection';
import { WorkshopsSection } from '@/components/sections/WorkshopsSection';

export function HomePage() {
  return (
    <div>
      <HeroSection />
      <IntroSection />
      <ProgramsSection />
      <WhySection />
      <WorkshopsSection />
      <AiShowcaseSection />
      <JourneySection />
      <FinalCtaSection />
    </div>
  );
}
