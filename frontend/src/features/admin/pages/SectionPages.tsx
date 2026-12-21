import { DashboardSectionPage } from '@/components/layout/DashboardSectionPage';

export { AdminAdmissionsPage } from '@/features/admin/pages/AdmissionsPage';
export { AdminTeachersPage } from '@/features/admin/pages/TeachersPage';
export { AdminCoursesPage } from '@/features/admin/pages/CoursesPage';
export { AdminBatchesPage } from '@/features/admin/pages/BatchesPage';

export function AdminSettingsPage() {
  return (
    <DashboardSectionPage
      eyebrow="Admin"
      title="Academy Settings"
      description="Academy profile, admission requirements, and public content settings will connect here later."
    />
  );
}
