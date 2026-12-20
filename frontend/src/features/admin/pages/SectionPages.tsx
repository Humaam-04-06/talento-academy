import { DashboardSectionPage } from '@/components/layout/DashboardSectionPage';

export function AdminAdmissionsPage() {
  return (
    <DashboardSectionPage
      eyebrow="Admin"
      title="Student Admissions"
      description="Application review will load real admission records. No applicant data is invented on this screen."
    />
  );
}

export function AdminStudentsPage() {
  return (
    <DashboardSectionPage
      eyebrow="Admin"
      title="Student Management"
      description="Student accounts, admission records, and enrollments will appear from authorized admin APIs."
    />
  );
}

export function AdminTeachersPage() {
  return (
    <DashboardSectionPage
      eyebrow="Admin"
      title="Teacher Management"
      description="Teacher invitations and course assignments will appear after those admin APIs are available."
    />
  );
}

export function AdminCoursesPage() {
  return (
    <DashboardSectionPage
      eyebrow="Admin"
      title="Course Management"
      description="Course create, publish, close, and archive actions will connect to the course CRUD APIs."
    />
  );
}

export function AdminBatchesPage() {
  return (
    <DashboardSectionPage
      eyebrow="Admin"
      title="Batch Management"
      description="Batch records will appear after the batch APIs are available."
    />
  );
}

export function AdminEnrollmentsPage() {
  return (
    <DashboardSectionPage
      eyebrow="Admin"
      title="Enrollment Management"
      description="Enrollment activation stays separate from admission approval and will load from enrollment APIs."
    />
  );
}

export function AdminSettingsPage() {
  return (
    <DashboardSectionPage
      eyebrow="Admin"
      title="Academy Settings"
      description="Academy profile, admission requirements, and public content settings will connect here later."
    />
  );
}
