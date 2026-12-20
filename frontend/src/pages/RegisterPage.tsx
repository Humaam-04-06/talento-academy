import { Container } from '@/components/ui/Container';
import { PageHero } from '@/components/ui/PageHero';
import { AdmissionWizard } from '@/features/admissions/AdmissionWizard';

export function RegisterPage() {
  return (
    <div>
      <PageHero
        eyebrow="Student admission"
        title="Apply to Talento Academy"
        description="Complete the admission application. Creating an account does not approve admission or enroll you in a course."
      />
      <Container className="max-w-4xl py-12 md:py-16">
        <AdmissionWizard />
      </Container>
    </div>
  );
}
