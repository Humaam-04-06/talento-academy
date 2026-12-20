import { DashboardSectionPage } from '@/components/layout/DashboardSectionPage';

export function StudentProfilePage() {
  return (
    <DashboardSectionPage
      eyebrow="Student"
      title="My Profile"
      description="Personal biodata, education details, and application information will load from the student profile API."
    />
  );
}
