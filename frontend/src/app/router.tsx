import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { DashboardRedirect } from '@/app/DashboardRedirect';
import { ProtectedRoute } from '@/app/ProtectedRoute';
import { RoleRoute } from '@/app/RoleRoute';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { MainLayout } from '@/components/layout/MainLayout';
import { HomePage } from '@/pages/HomePage';

function RouteLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center bg-matte text-sm text-muted">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-lime" />
    </div>
  );
}

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<RouteLoader />}>{node}</Suspense>;
}

const AboutPage = lazy(() => import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const AiLearningPage = lazy(() => import('@/pages/AiLearningPage').then((m) => ({ default: m.AiLearningPage })));
const CourseDetailPage = lazy(() => import('@/pages/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage })));
const CoursesPage = lazy(() => import('@/pages/CoursesPage').then((m) => ({ default: m.CoursesPage })));
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const InquiryPage = lazy(() => import('@/pages/InquiryPage').then((m) => ({ default: m.InquiryPage })));
const LoginPage = lazy(() => import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const MentorsPage = lazy(() => import('@/pages/MentorsPage').then((m) => ({ default: m.MentorsPage })));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const RegisterPage = lazy(() => import('@/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const TeacherAcceptInvitePage = lazy(() => import('@/pages/TeacherAcceptInvitePage').then((m) => ({ default: m.TeacherAcceptInvitePage })));
const WorkshopsPage = lazy(() => import('@/pages/WorkshopsPage').then((m) => ({ default: m.WorkshopsPage })));

const AcademyAssistantPage = lazy(() => import('@/features/academy-assistant/AcademyAssistantPage').then((m) => ({ default: m.AcademyAssistantPage })));
const CourseAdvisorPage = lazy(() => import('@/features/course-advisor/CourseAdvisorPage').then((m) => ({ default: m.CourseAdvisorPage })));

const AdminLayout = lazy(() => import('@/features/admin/layout/AdminLayout').then((m) => ({ default: m.AdminLayout })));
const AdminDashboardPage = lazy(() => import('@/features/admin/pages/DashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const CourseCurriculumEditor = lazy(() => import('@/features/admin/pages/CourseCurriculumEditor').then((m) => ({ default: m.CourseCurriculumEditor })));
const AdminAdmissionsPage = lazy(() => import('@/features/admin/pages/SectionPages').then((m) => ({ default: m.AdminAdmissionsPage })));
const AdminBatchesPage = lazy(() => import('@/features/admin/pages/SectionPages').then((m) => ({ default: m.AdminBatchesPage })));
const AdminCoursesPage = lazy(() => import('@/features/admin/pages/SectionPages').then((m) => ({ default: m.AdminCoursesPage })));
const AdminSettingsPage = lazy(() => import('@/features/admin/pages/SectionPages').then((m) => ({ default: m.AdminSettingsPage })));
const AdminTeachersPage = lazy(() => import('@/features/admin/pages/SectionPages').then((m) => ({ default: m.AdminTeachersPage })));
const AdminWorkshopsPage = lazy(() => import('@/features/admin/pages/SectionPages').then((m) => ({ default: m.AdminWorkshopsPage })));

const StudentLayout = lazy(() => import('@/features/student/layout/StudentLayout').then((m) => ({ default: m.StudentLayout })));
const StudentDashboardPage = lazy(() => import('@/features/student/pages/DashboardPage').then((m) => ({ default: m.StudentDashboardPage })));
const StudentProfilePage = lazy(() => import('@/features/student/pages/ProfilePage').then((m) => ({ default: m.StudentProfilePage })));
const StudentCoursesPage = lazy(() => import('@/features/student/pages/SectionPages').then((m) => ({ default: m.StudentCoursesPage })));
const StudentCourseDetailPage = lazy(() => import('@/features/student/pages/CourseDetailPage').then((m) => ({ default: m.StudentCourseDetailPage })));
const StudentAssignmentsPage = lazy(() => import('@/features/student/pages/AssignmentsPage').then((m) => ({ default: m.StudentAssignmentsPage })));
const StudentQuizAssessmentPage = lazy(() => import('@/features/student/pages/QuizAssessmentPage').then((m) => ({ default: m.StudentQuizAssessmentPage })));
const StudentMockInterviewPage = lazy(() => import('@/features/student/pages/MockInterviewPage').then((m) => ({ default: m.StudentMockInterviewPage })));

const TeacherLayout = lazy(() => import('@/features/teacher/layout/TeacherLayout').then((m) => ({ default: m.TeacherLayout })));
const TeacherDashboardPage = lazy(() => import('@/features/teacher/pages/DashboardPage').then((m) => ({ default: m.TeacherDashboardPage })));
const TeacherProfilePage = lazy(() => import('@/features/teacher/pages/SectionPages').then((m) => ({ default: m.TeacherProfilePage })));
const TeacherCoursesPage = lazy(() => import('@/features/teacher/pages/SectionPages').then((m) => ({ default: m.TeacherCoursesPage })));
const TeacherBatchesPage = lazy(() => import('@/features/teacher/pages/SectionPages').then((m) => ({ default: m.TeacherBatchesPage })));
const TeacherStudentsPage = lazy(() => import('@/features/teacher/pages/SectionPages').then((m) => ({ default: m.TeacherStudentsPage })));
const TeacherAssignmentsPage = lazy(() => import('@/features/teacher/pages/SectionPages').then((m) => ({ default: m.TeacherAssignmentsPage })));
const TeacherQuizzesPage = lazy(() => import('@/features/teacher/pages/QuizzesPage').then((m) => ({ default: m.TeacherQuizzesPage })));
const TeacherSubmissionsPage = lazy(() => import('@/features/teacher/pages/SectionPages').then((m) => ({ default: m.TeacherSubmissionsPage })));
const TeacherSettingsPage = lazy(() => import('@/features/teacher/pages/SectionPages').then((m) => ({ default: m.TeacherSettingsPage })));

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: withSuspense(<AboutPage />) },
      { path: 'courses', element: withSuspense(<CoursesPage />) },
      { path: 'courses/:id', element: withSuspense(<CourseDetailPage />) },
      { path: 'workshops', element: withSuspense(<WorkshopsPage />) },
      { path: 'mentors', element: withSuspense(<MentorsPage />) },
      { path: 'register', element: withSuspense(<RegisterPage />) },
      { path: 'inquiry', element: withSuspense(<InquiryPage />) },
      { path: 'contact', element: withSuspense(<InquiryPage />) },
      { path: 'ai', element: withSuspense(<AiLearningPage />) },
      { path: 'ai/course-advisor', element: withSuspense(<CourseAdvisorPage />) },
      { path: 'ai/academy-assistant', element: <Navigate to="/student/assistant" replace /> },
      { path: 'ai/public-faq', element: <Navigate to="/" replace /> },
      { path: 'ai/learning-path', element: <Navigate to="/ai/course-advisor" replace /> },
      { path: 'ai/mock-interview', element: <Navigate to="/student/mock-interview" replace /> },
      { path: 'ai/assessment', element: <Navigate to="/student/quiz" replace /> },
      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      { path: 'login', element: withSuspense(<LoginPage />) },
      { path: 'teacher/accept-invite', element: withSuspense(<TeacherAcceptInvitePage />) },
      { path: 'signup', element: <Navigate to="/register" replace /> },
      { path: 'forgot-password', element: withSuspense(<ForgotPasswordPage />) },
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
          {withSuspense(<StudentLayout />)}
        </RoleRoute>
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: withSuspense(<StudentDashboardPage />) },
      { path: 'profile', element: withSuspense(<StudentProfilePage />) },
      { path: 'courses', element: withSuspense(<StudentCoursesPage />) },
      { path: 'courses/:courseId', element: withSuspense(<StudentCourseDetailPage />) },
      { path: 'assignments', element: withSuspense(<StudentAssignmentsPage />) },
      { path: 'assistant', element: withSuspense(<AcademyAssistantPage />) },
      { path: 'quiz', element: withSuspense(<StudentQuizAssessmentPage />) },
      { path: 'mock-interview', element: withSuspense(<StudentMockInterviewPage />) },
      { path: 'settings', element: <Navigate to="/student/dashboard" replace /> },
    ],
  },
  {
    path: 'teacher',
    element: (
      <ProtectedRoute>
        <RoleRoute role="teacher">
          {withSuspense(<TeacherLayout />)}
        </RoleRoute>
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: withSuspense(<TeacherDashboardPage />) },
      { path: 'profile', element: withSuspense(<TeacherProfilePage />) },
      { path: 'courses', element: withSuspense(<TeacherCoursesPage />) },
      { path: 'batches', element: withSuspense(<TeacherBatchesPage />) },
      { path: 'students', element: withSuspense(<TeacherStudentsPage />) },
      { path: 'assignments', element: withSuspense(<TeacherAssignmentsPage />) },
      { path: 'quizzes', element: withSuspense(<TeacherQuizzesPage />) },
      { path: 'submissions', element: withSuspense(<TeacherSubmissionsPage />) },
      { path: 'settings', element: withSuspense(<TeacherSettingsPage />) },
    ],
  },
  {
    path: 'admin',
    element: (
      <ProtectedRoute>
        <RoleRoute role="admin">
          {withSuspense(<AdminLayout />)}
        </RoleRoute>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: withSuspense(<AdminDashboardPage />) },
      { path: 'admissions', element: withSuspense(<AdminAdmissionsPage />) },
      { path: 'teachers', element: withSuspense(<AdminTeachersPage />) },
      { path: 'courses', element: withSuspense(<AdminCoursesPage />) },
      { path: 'courses/curriculum', element: withSuspense(<CourseCurriculumEditor />) },
      { path: 'batches', element: withSuspense(<AdminBatchesPage />) },
      { path: 'workshops', element: withSuspense(<AdminWorkshopsPage />) },
      { path: 'settings', element: withSuspense(<AdminSettingsPage />) },
    ],
  },
]);
