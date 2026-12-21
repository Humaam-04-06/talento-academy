import { DashboardLayout } from '@/components/layout/DashboardLayout';

const items = [
  { to: '/student/dashboard', label: 'Dashboard' },
  { to: '/student/profile', label: 'My Profile' },
  { to: '/student/courses', label: 'My Courses' },
  { to: '/student/assistant', label: 'Academy Assistant' },
  { to: '/student/quiz', label: 'Quiz & Assessment' },
  { to: '/student/mock-interview', label: 'Mock Interview' },
  { to: '/student/settings', label: 'Settings' },
];

export function StudentLayout() {
  return <DashboardLayout title="Student dashboard" items={items} />;
}
