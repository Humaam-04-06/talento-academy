import {
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Layers3,
  Settings,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

const items = [
  { to: '/teacher/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/teacher/profile', label: 'My Profile', icon: <GraduationCap className="h-4 w-4" /> },
  { to: '/teacher/courses', label: 'My Courses', icon: <BookOpen className="h-4 w-4" /> },
  { to: '/teacher/batches', label: 'My Batches', icon: <Layers3 className="h-4 w-4" /> },
  { to: '/teacher/students', label: 'My Students', icon: <Users className="h-4 w-4" /> },
  { to: '/teacher/assignments', label: 'Assignments', icon: <FileText className="h-4 w-4" /> },
  { to: '/teacher/quizzes', label: 'Quiz & Assessment', icon: <ClipboardCheck className="h-4 w-4" /> },
  { to: '/teacher/submissions', label: 'Submissions', icon: <FileText className="h-4 w-4" /> },
  { to: '/teacher/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
];

export function TeacherLayout() {
  return <DashboardLayout title="Teacher dashboard" items={items} />;
}
