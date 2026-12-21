import { useQuery } from '@tanstack/react-query';
import { BookOpen, GraduationCap, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { StatCard } from '@/components/dashboard/StatCard';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchMyAdmissions } from '@/services/admissionApi';
import { fetchMyEnrollments, fetchMyStudentProfile } from '@/services/enrollmentApi';
import { studentCourseStatusLabel } from '@/utils/statusLabels';

export function StudentDashboardPage() {
  const { user, token } = useAuth();
  const admissionsQuery = useQuery({ queryKey: ['admission-me'], queryFn: () => fetchMyAdmissions(token) });
  const enrollmentsQuery = useQuery({ queryKey: ['student-enrollments'], queryFn: () => fetchMyEnrollments(token) });
  const profileQuery = useQuery({ queryKey: ['student-profile'], queryFn: () => fetchMyStudentProfile(token) });
  const loading = admissionsQuery.isLoading || enrollmentsQuery.isLoading || profileQuery.isLoading;
  const failed = admissionsQuery.isError || enrollmentsQuery.isError || profileQuery.isError;
  const enrollments = enrollmentsQuery.data ?? [];
  const pending = (admissionsQuery.data ?? []).filter((item) => item.status !== 'APPROVED' && item.status !== 'REJECTED');
  const active = enrollments.filter((item) => item.status === 'ACTIVE');
  const completed = enrollments.filter((item) => item.status === 'COMPLETED');

  return (
    <div>
      <PageHeader
        eyebrow="Student"
        title={`Welcome${user ? `, ${user.name}` : ''}`}
        description="Your courses, profile, and learning progress load from the academy server."
      />
      {loading ? <Skeleton className="h-40" /> : null}
      {failed ? (
        <ErrorState
          title="Dashboard records unavailable"
          description="Student records appear only after the academy APIs respond."
          onRetry={() => {
            void admissionsQuery.refetch();
            void enrollmentsQuery.refetch();
            void profileQuery.refetch();
          }}
        />
      ) : null}
      {!loading && !failed ? (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Active courses" value={active.length} to="/student/courses" icon={<BookOpen className="h-5 w-5 text-lime" />} />
            <StatCard label="Pending courses" value={pending.length} to="/student/courses" icon={<GraduationCap className="h-5 w-5 text-lime" />} />
            <StatCard label="Completed" value={completed.length} to="/student/courses" icon={<UserRound className="h-5 w-5 text-lime" />} />
          </div>
          <div className="mt-8 grid gap-3 md:grid-cols-3">
            <Link to="/student/assistant" className="rounded-[24px] border border-line bg-charcoal p-5">
              <p className="font-display text-xl">Academy Assistant</p>
              <p className="mt-2 text-sm text-muted">Ask about your courses, admissions, and academy records.</p>
            </Link>
            <Link to="/student/quiz" className="rounded-[24px] border border-line bg-charcoal p-5">
              <p className="font-display text-xl">Quiz & Assessment</p>
              <p className="mt-2 text-sm text-muted">Take teacher quizzes and short practice assessments.</p>
            </Link>
            <Link to="/student/mock-interview" className="rounded-[24px] border border-line bg-charcoal p-5">
              <p className="font-display text-xl">Mock Interview</p>
              <p className="mt-2 text-sm text-muted">Practice interview questions with structured feedback.</p>
            </Link>
          </div>
          <section className="mt-8 rounded-[28px] border border-line bg-charcoal p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">{profileQuery.data?.name}</h2>
                <p className="mt-1 text-sm text-muted">{profileQuery.data?.email}</p>
              </div>
              <Link to="/student/profile" className="text-sm text-lime">
                Open profile
              </Link>
            </div>
            <div className="mt-6 grid gap-3">
              {[...enrollments].slice(0, 3).map((enrollment) => (
                <Link
                  key={enrollment._id ?? enrollment.id}
                  to={`/student/courses/${typeof enrollment.course === 'object' ? enrollment.course?._id : enrollment.course}`}
                  className="rounded-2xl border border-line px-4 py-3"
                >
                  <p className="font-semibold">
                    {typeof enrollment.course === 'object' ? enrollment.course?.title : 'Course'}
                  </p>
                  <p className="text-sm text-muted">{studentCourseStatusLabel(enrollment.status)}</p>
                </Link>
              ))}
              {enrollments.length === 0
                ? pending.map((application) => (
                    <div key={application.applicationId} className="rounded-2xl border border-line px-4 py-3">
                      <p className="font-semibold">
                        {typeof application.course === 'object' ? application.course?.title : 'Course'}
                      </p>
                      <p className="text-sm text-muted">{studentCourseStatusLabel(application.status)}</p>
                    </div>
                  ))
                : null}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
