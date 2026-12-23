import { BookOpen, ClipboardList, GraduationCap, Layers3, LayoutDashboard, Library, Settings, Video } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

const items = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/admin/admissions', label: 'Admissions', icon: <ClipboardList className="h-4 w-4" /> },
  { to: '/admin/teachers', label: 'Teachers', icon: <GraduationCap className="h-4 w-4" /> },
  { to: '/admin/courses', label: 'Courses', icon: <BookOpen className="h-4 w-4" /> },
  { to: '/admin/courses/curriculum', label: 'Curriculum', icon: <Library className="h-4 w-4" /> },
  { to: '/admin/batches', label: 'Batches', icon: <Layers3 className="h-4 w-4" /> },
  { to: '/admin/workshops', label: 'Workshops', icon: <Video className="h-4 w-4" /> },
  { to: '/admin/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
];

export function AdminLayout() {
  return <DashboardLayout title="Admin dashboard" items={items} />;
}
