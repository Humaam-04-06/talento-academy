import { createBrowserRouter, Navigate } from 'react-router-dom';
import { DashboardRedirect } from '@/app/DashboardRedirect';
import { ProtectedRoute } from '@/app/ProtectedRoute';
import { RoleRoute } from '@/app/RoleRoute';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { MainLayout } from '@/components/layout/MainLayout';
import { AdminLayout } from '@/features/admin/layout/AdminLayout';
import { AdminDashboardPage } from '@/features/admin/pages/DashboardPage';
import { CourseCurriculumEditor } from '@/features/admin/pages/CourseCurriculumEditor';
import {
  AdminAdmissionsPage,
  AdminBatchesPage,
  AdminCoursesPage,
  AdminEnrollmentsPage,
  AdminSettingsPage,
  AdminStudentsPage,
  AdminTeachersPage,
} from '@/features/admin/pages/SectionPages';
import { AcademyAssistantPage } from '@/features/academy-assistant/AcademyAssistantPage';
import { AssessmentPage } from '@/features/assessment/AssessmentPage';
import { CourseAdvisorPage } from '@/features/course-advisor/CourseAdvisorPage';
import { LearningPathPage } from '@/features/learning-path/LearningPathPage';
import { MockInterviewPage } from '@/features/mock-interview/MockInterviewPage';
import { StudentLayout } from '@/features/student/layout/StudentLayout';
import { AdmissionStatusPage } from '@/features/student/pages/AdmissionStatusPage';
import { StudentDashboardPage } from '@/features/student/pages/DashboardPage';
import { StudentProfilePage } from '@/features/student/pages/ProfilePage';
import {
  StudentCompletedPage,
  StudentCoursesPage,
  StudentPendingPage,
} from '@/features/student/pages/SectionPages';
import { StudentSettingsPage } from '@/features/student/pages/SettingsPage';
import { TeacherLayout } from '@/features/teacher/layout/TeacherLayout';
import { TeacherDashboardPage } from '@/features/teacher/pages/DashboardPage';
import {
  TeacherBatchesPage,
  TeacherCoursesPage,
  TeacherProfilePage,
  TeacherSettingsPage,
  TeacherStudentsPage,
} from '@/features/teacher/pages/SectionPages';
import { AboutPage } from '@/pages/AboutPage';
import { AiLearningPage } from '@/pages/AiLearningPage';
import { CourseDetailPage } from '@/pages/CourseDetailPage';
import { CoursesPage } from '@/pages/CoursesPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { HomePage } from '@/pages/HomePage';
import { InquiryPage } from '@/pages/InquiryPage';
import { LoginPage } from '@/pages/LoginPage';
import { MentorsPage } from '@/pages/MentorsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { WorkshopsPage } from '@/pages/WorkshopsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'courses', element: <CoursesPage /> },
      { path: 'courses/:id', element: <CourseDetailPage /> },
      { path: 'workshops', element: <WorkshopsPage /> },
      { path: 'mentors', element: <MentorsPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'inquiry', element: <InquiryPage /> },
      { path: 'contact', element: <InquiryPage /> },
      { path: 'ai', element: <AiLearningPage /> },
      { path: 'ai/course-advisor', element: <CourseAdvisorPage /> },
      { path: 'ai/academy-assistant', element: <AcademyAssistantPage /> },
      { path: 'ai/learning-path', element: <LearningPathPage /> },
      { path: 'ai/mock-interview', element: <MockInterviewPage /> },
      { path: 'ai/assessment', element: <AssessmentPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <Navigate to="/register" replace /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  {
    path: 'dashboard',
    element: (
      <ProtectedRoute>
        <DashboardRedirect />
      </ProtectedRoute>
    ),
  },
  {
    path: 'student',
    element: (
      <ProtectedRoute>
        <RoleRoute role="student">
          <StudentLayout />
        </RoleRoute>
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: <StudentDashboardPage /> },
      { path: 'profile', element: <StudentProfilePage /> },
      { path: 'courses', element: <StudentCoursesPage /> },
      { path: 'pending', element: <StudentPendingPage /> },
      { path: 'completed', element: <StudentCompletedPage /> },
      { path: 'admission', element: <AdmissionStatusPage /> },
      { path: 'settings', element: <StudentSettingsPage /> },
    ],
  },
  {
    path: 'teacher',
    element: (
      <ProtectedRoute>
        <RoleRoute role="teacher">
          <TeacherLayout />
        </RoleRoute>
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: <TeacherDashboardPage /> },
      { path: 'profile', element: <TeacherProfilePage /> },
      { path: 'courses', element: <TeacherCoursesPage /> },
      { path: 'batches', element: <TeacherBatchesPage /> },
      { path: 'students', element: <TeacherStudentsPage /> },
      { path: 'settings', element: <TeacherSettingsPage /> },
    ],
  },
  {
    path: 'admin',
    element: (
      <ProtectedRoute>
        <RoleRoute role="admin">
          <AdminLayout />
        </RoleRoute>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <AdminDashboardPage /> },
      { path: 'admissions', element: <AdminAdmissionsPage /> },
      { path: 'students', element: <AdminStudentsPage /> },
      { path: 'teachers', element: <AdminTeachersPage /> },
      { path: 'courses', element: <AdminCoursesPage /> },
      { path: 'courses/curriculum', element: <CourseCurriculumEditor /> },
      { path: 'batches', element: <AdminBatchesPage /> },
      { path: 'enrollments', element: <AdminEnrollmentsPage /> },
      { path: 'settings', element: <AdminSettingsPage /> },
    ],
  },
]);
