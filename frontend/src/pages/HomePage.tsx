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
      <div className="perf-section">
        <IntroSection />
      </div>
      <div className="perf-section">
        <ProgramsSection />
      </div>
      <div className="perf-section">
        <WhySection />
      </div>
      <div className="perf-section">
        <WorkshopsSection />
      </div>
      <div className="perf-section">
        <AiShowcaseSection />
      </div>
      <div className="perf-section">
        <JourneySection />
      </div>
      <div className="perf-section">
        <FinalCtaSection />
      </div>
    </div>
  );
}
