import { DashboardLayout } from '@/components/layout/DashboardLayout';

const items = [
  { to: '/admin/dashboard', label: 'Dashboard' },
  { to: '/admin/admissions', label: 'Admissions' },
  { to: '/admin/teachers', label: 'Teachers' },
  { to: '/admin/courses', label: 'Courses' },
  { to: '/admin/courses/curriculum', label: 'Curriculum' },
  { to: '/admin/batches', label: 'Batches' },
  { to: '/admin/settings', label: 'Settings' },
];

export function AdminLayout() {
  return <DashboardLayout title="Admin dashboard" items={items} />;
}
