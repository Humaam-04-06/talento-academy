import { DashboardLayout } from '@/components/layout/DashboardLayout';

const items = [
  { to: '/student/dashboard', label: 'Dashboard' },
  { to: '/student/profile', label: 'My Profile' },
  { to: '/student/courses', label: 'My Courses' },
  { to: '/student/pending', label: 'Pending Applications' },
  { to: '/student/completed', label: 'Completed Courses' },
  { to: '/student/admission', label: 'Admission Status' },
  { to: '/student/settings', label: 'Settings' },
];

export function StudentLayout() {
  return <DashboardLayout title="Student dashboard" items={items} />;
}
