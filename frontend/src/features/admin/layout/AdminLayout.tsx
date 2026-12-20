import { DashboardLayout } from '@/components/layout/DashboardLayout';

const items = [
  { to: '/admin/dashboard', label: 'Dashboard' },
  { to: '/admin/admissions', label: 'Admissions' },
  { to: '/admin/students', label: 'Students' },
  { to: '/admin/teachers', label: 'Teachers' },
  { to: '/admin/courses', label: 'Courses' },
  { to: '/admin/courses/curriculum', label: 'Curriculum' },
  { to: '/admin/batches', label: 'Batches' },
  { to: '/admin/enrollments', label: 'Enrollments' },
  { to: '/admin/settings', label: 'Settings' },
];

export function AdminLayout() {
  return <DashboardLayout title="Admin dashboard" items={items} />;
}
