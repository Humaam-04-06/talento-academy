import { createBrowserRouter } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { AcademyAssistantPage } from '@/features/academy-assistant/AcademyAssistantPage';
import { AssessmentPage } from '@/features/assessment/AssessmentPage';
import { CourseAdvisorPage } from '@/features/course-advisor/CourseAdvisorPage';
import { LearningPathPage } from '@/features/learning-path/LearningPathPage';
import { MockInterviewPage } from '@/features/mock-interview/MockInterviewPage';
import { AboutPage } from '@/pages/AboutPage';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { CourseDetailPage } from '@/pages/CourseDetailPage';
import { CoursesPage } from '@/pages/CoursesPage';
import { HomePage } from '@/pages/HomePage';
import { InquiryPage } from '@/pages/InquiryPage';
import { MentorsPage } from '@/pages/MentorsPage';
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
      { path: 'ai/course-advisor', element: <CourseAdvisorPage /> },
      { path: 'ai/academy-assistant', element: <AcademyAssistantPage /> },
      { path: 'ai/learning-path', element: <LearningPathPage /> },
      { path: 'ai/mock-interview', element: <MockInterviewPage /> },
      { path: 'ai/assessment', element: <AssessmentPage /> },
      { path: 'admin', element: <AdminDashboardPage /> },
    ],
  },
]);
