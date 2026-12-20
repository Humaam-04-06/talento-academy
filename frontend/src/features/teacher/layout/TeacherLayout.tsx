import { DashboardLayout } from '@/components/layout/DashboardLayout';

const items = [
  { to: '/teacher/dashboard', label: 'Dashboard' },
  { to: '/teacher/profile', label: 'My Profile' },
  { to: '/teacher/courses', label: 'My Courses' },
  { to: '/teacher/batches', label: 'My Batches' },
  { to: '/teacher/students', label: 'My Students' },
  { to: '/teacher/settings', label: 'Settings' },
];

export function TeacherLayout() {
  return <DashboardLayout title="Teacher dashboard" items={items} />;
}
