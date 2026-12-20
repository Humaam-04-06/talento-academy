import { DashboardSectionPage } from '@/components/layout/DashboardSectionPage';

export function TeacherProfilePage() {
  return (
    <DashboardSectionPage
      eyebrow="Teacher"
      title="My Profile"
      description="Teacher biography and account status will load from the teacher profile API. Role and assignment privileges stay read-only."
    />
  );
}

export function TeacherCoursesPage() {
  return (
    <DashboardSectionPage
      eyebrow="Teacher"
      title="My Courses"
      description="Only courses assigned by Admin will appear here."
    />
  );
}

export function TeacherBatchesPage() {
  return (
    <DashboardSectionPage
      eyebrow="Teacher"
      title="My Batches"
      description="Only batches belonging to assigned courses will appear here."
    />
  );
}

export function TeacherStudentsPage() {
  return (
    <DashboardSectionPage
      eyebrow="Teacher"
      title="My Students"
      description="Student lists are limited to assigned batches and will load from authorized teacher APIs."
    />
  );
}

export function TeacherSettingsPage() {
  return (
    <DashboardSectionPage
      eyebrow="Teacher"
      title="Settings"
      description="Account settings will connect after the teacher account APIs are available."
    />
  );
}
