import { Container } from '@/components/ui/Container';
import { PageHero } from '@/components/ui/PageHero';
import { RegistrationWizard } from '@/features/student-registration/RegistrationWizard';

export function RegisterPage() {
  return (
    <div>
      <PageHero
        eyebrow="Student onboarding"
        title="Enter Talento Academy"
        description="A short registration journey for students. Account creation uses the academy authentication service. Learning preferences stay in this onboarding flow."
      />
      <Container className="max-w-4xl py-12 md:py-16">
        <RegistrationWizard />
      </Container>
    </div>
  );
}
