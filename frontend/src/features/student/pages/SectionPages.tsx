import { DashboardSectionPage } from '@/components/layout/DashboardSectionPage';

export function StudentCoursesPage() {
  return (
    <DashboardSectionPage
      eyebrow="Student"
      title="My Courses"
      description="Active enrolled courses and assigned batches will appear here after enrollment is activated."
    />
  );
}

export function StudentPendingPage() {
  return (
    <DashboardSectionPage
      eyebrow="Student"
      title="Pending Applications"
      description="Admission applications and enrollments that are not yet active will appear here."
    />
  );
}

export function StudentCompletedPage() {
  return (
    <DashboardSectionPage
      eyebrow="Student"
      title="Completed Courses"
      description="A course appears here only after completion is confirmed. Scheduled duration alone is not treated as completion."
    />
  );
}
