import { BookOpen, Bot, ClipboardCheck, FileText, LayoutDashboard, MessageSquare, UserRound } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

const items = [
  { to: '/student/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/student/profile', label: 'My Profile', icon: <UserRound className="h-4 w-4" /> },
  { to: '/student/courses', label: 'My Courses', icon: <BookOpen className="h-4 w-4" /> },
  { to: '/student/assignments', label: 'Assignments', icon: <FileText className="h-4 w-4" /> },
  { to: '/student/assistant', label: 'Academy Assistant', icon: <Bot className="h-4 w-4" /> },
  { to: '/student/quiz', label: 'Quiz & Assessment', icon: <ClipboardCheck className="h-4 w-4" /> },
  { to: '/student/mock-interview', label: 'Mock Interview', icon: <MessageSquare className="h-4 w-4" /> },
];

export function StudentLayout() {
  return <DashboardLayout title="Student dashboard" items={items} />;
}
