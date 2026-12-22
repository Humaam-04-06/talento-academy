import { useQuery } from '@tanstack/react-query';
import { BookOpen, FileText, GraduationCap, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { StatCard } from '@/components/dashboard/StatCard';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchMyAdmissions } from '@/services/admissionApi';
import { fetchMyEnrollments, fetchMyStudentProfile } from '@/services/enrollmentApi';
import { fetchAssignments } from '@/services/assignmentApi';
import { fetchQuizzes } from '@/services/quizApi';
import { liveQueryOptions } from '@/utils/liveQuery';
import { studentCourseStatusLabel } from '@/utils/statusLabels';

export function StudentDashboardPage() {
  const { user, token } = useAuth();
  const admissionsQuery = useQuery({ queryKey: ['admission-me'], queryFn: () => fetchMyAdmissions(token) });
  const enrollmentsQuery = useQuery({ queryKey: ['student-enrollments'], queryFn: () => fetchMyEnrollments(token) });
  const profileQuery = useQuery({ queryKey: ['student-profile'], queryFn: () => fetchMyStudentProfile(token) });
  const quizzesQuery = useQuery({
    queryKey: ['student-quizzes'],
    queryFn: () => fetchQuizzes(token),
    enabled: Boolean(token),
    ...liveQueryOptions,
  });
  const assignmentsQuery = useQuery({
    queryKey: ['student-assignments'],
    queryFn: () => fetchAssignments(token),
    enabled: Boolean(token),
    ...liveQueryOptions,
  });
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
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : null}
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
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Active courses" value={active.length} to="/student/courses" icon={<BookOpen className="h-5 w-5 text-lime" />} />
            <StatCard label="Pending courses" value={pending.length} to="/student/courses" icon={<GraduationCap className="h-5 w-5 text-lime" />} />
            <StatCard label="Completed" value={completed.length} to="/student/courses" icon={<UserRound className="h-5 w-5 text-lime" />} />
            <StatCard
              label="Open assignments"
              value={(assignmentsQuery.data ?? []).filter((assignment) => assignment.submission?.status !== 'GRADED').length}
              to="/student/assignments"
              icon={<FileText className="h-5 w-5 text-lime" />}
            />
          </div>
          <div className="mt-8 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <Link to="/student/assignments" className="rounded-[24px] border border-line bg-charcoal p-5">
              <p className="font-display text-xl">Assignments</p>
              <p className="mt-2 text-sm text-muted">Receive teacher assignments for your batch and submit your work.</p>
            </Link>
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
                <h2 className="font-display text-2xl">Incoming quizzes</h2>
                <p className="mt-1 text-sm text-muted">Published teacher quizzes appear here automatically. Open one to start and complete it.</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full border border-lime/40 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-lime">
                  Live
                </span>
                <Link to="/student/quiz" className="text-sm text-lime">
                  Open quizzes
                </Link>
              </div>
            </div>
            {quizzesQuery.isError ? <p className="mt-4 text-sm text-muted">Quiz updates will appear after the academy server responds.</p> : null}
            <div className="mt-4 grid gap-3">
              {(quizzesQuery.data ?? []).map((quiz) => (
                <Link key={quiz.id} to="/student/quiz" className="rounded-2xl border border-line px-4 py-3">
                  <p className="font-semibold">{quiz.title}</p>
                  <p className="text-sm text-muted">
                    {typeof quiz.course === 'object' ? quiz.course?.title : 'Course'} · {quiz.questions.length} MCQs
                    {quiz.timeLimitMinutes ? ` · ${quiz.timeLimitMinutes} min` : ''}
                    {quiz.attemptStatus && quiz.attemptStatus !== 'NOT_STARTED' ? ` · ${quiz.attemptStatus === 'CANCELLED' ? 'Cancelled' : quiz.attemptStatus === 'IN_PROGRESS' ? 'In progress' : 'Completed'}` : ''}
                  </p>
                </Link>
              ))}
              {!quizzesQuery.isLoading && (quizzesQuery.data?.length ?? 0) === 0 ? (
                <p className="text-sm text-muted">No teacher quiz has been published for your courses yet.</p>
              ) : null}
            </div>
          </section>
          <section className="mt-8 rounded-[28px] border border-line bg-charcoal p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">Incoming assignments</h2>
                <p className="mt-1 text-sm text-muted">Assignments published for your batch appear here. Open one to submit your work.</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full border border-lime/40 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-lime">
                  Live
                </span>
                <Link to="/student/assignments" className="text-sm text-lime">
                  Open assignments
                </Link>
              </div>
            </div>
            {assignmentsQuery.isError ? (
              <p className="mt-4 text-sm text-muted">Assignment updates will appear after the academy server responds.</p>
            ) : null}
            <div className="mt-4 grid gap-3">
              {(assignmentsQuery.data ?? []).slice(0, 5).map((assignment) => (
                <Link
                  key={assignment.id ?? assignment._id}
                  to="/student/assignments"
                  className="rounded-2xl border border-line px-4 py-3"
                >
                  <p className="font-semibold">{assignment.title}</p>
                  <p className="text-sm text-muted">
                    {typeof assignment.course === 'object' ? assignment.course?.title : 'Course'}
                    {typeof assignment.batch === 'object' && assignment.batch?.name ? ` · ${assignment.batch.name}` : ''}
                    {assignment.submission ? ` · ${assignment.submission.status}` : ' · Pending'}
                  </p>
                </Link>
              ))}
              {!assignmentsQuery.isLoading && (assignmentsQuery.data?.length ?? 0) === 0 ? (
                <p className="text-sm text-muted">No teacher assignment has been published for your batch yet.</p>
              ) : null}
            </div>
          </section>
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
