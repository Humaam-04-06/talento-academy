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
  AdminSettingsPage,
  AdminTeachersPage,
  AdminWorkshopsPage,
} from '@/features/admin/pages/SectionPages';
import { AcademyAssistantPage } from '@/features/academy-assistant/AcademyAssistantPage';
import { CourseAdvisorPage } from '@/features/course-advisor/CourseAdvisorPage';
import { StudentLayout } from '@/features/student/layout/StudentLayout';
import { StudentCourseDetailPage } from '@/features/student/pages/CourseDetailPage';
import { StudentDashboardPage } from '@/features/student/pages/DashboardPage';
import { StudentMockInterviewPage } from '@/features/student/pages/MockInterviewPage';
import { StudentProfilePage } from '@/features/student/pages/ProfilePage';
import { StudentQuizAssessmentPage } from '@/features/student/pages/QuizAssessmentPage';
import { StudentAssignmentsPage } from '@/features/student/pages/AssignmentsPage';
import { StudentCoursesPage } from '@/features/student/pages/SectionPages';
import { TeacherLayout } from '@/features/teacher/layout/TeacherLayout';
import { TeacherDashboardPage } from '@/features/teacher/pages/DashboardPage';
import {
  TeacherAssignmentsPage,
  TeacherBatchesPage,
  TeacherCoursesPage,
  TeacherProfilePage,
  TeacherSettingsPage,
  TeacherStudentsPage,
  TeacherSubmissionsPage,
} from '@/features/teacher/pages/SectionPages';
import { TeacherQuizzesPage } from '@/features/teacher/pages/QuizzesPage';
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
import { TeacherAcceptInvitePage } from '@/pages/TeacherAcceptInvitePage';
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
      { path: 'ai/academy-assistant', element: <Navigate to="/student/assistant" replace /> },
      { path: 'ai/public-faq', element: <Navigate to="/" replace /> },
      { path: 'ai/learning-path', element: <Navigate to="/ai/course-advisor" replace /> },
      { path: 'ai/mock-interview', element: <Navigate to="/student/mock-interview" replace /> },
      { path: 'ai/assessment', element: <Navigate to="/student/quiz" replace /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'teacher/accept-invite', element: <TeacherAcceptInvitePage /> },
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
      { path: 'courses/:courseId', element: <StudentCourseDetailPage /> },
      { path: 'assignments', element: <StudentAssignmentsPage /> },
      { path: 'assistant', element: <AcademyAssistantPage /> },
      { path: 'quiz', element: <StudentQuizAssessmentPage /> },
      { path: 'mock-interview', element: <StudentMockInterviewPage /> },
      { path: 'settings', element: <Navigate to="/student/dashboard" replace /> },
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
      { path: 'assignments', element: <TeacherAssignmentsPage /> },
      { path: 'quizzes', element: <TeacherQuizzesPage /> },
      { path: 'submissions', element: <TeacherSubmissionsPage /> },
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
      { path: 'teachers', element: <AdminTeachersPage /> },
      { path: 'courses', element: <AdminCoursesPage /> },
      { path: 'courses/curriculum', element: <CourseCurriculumEditor /> },
      { path: 'batches', element: <AdminBatchesPage /> },
      { path: 'workshops', element: <AdminWorkshopsPage /> },
      { path: 'settings', element: <AdminSettingsPage /> },
    ],
  },
]);
