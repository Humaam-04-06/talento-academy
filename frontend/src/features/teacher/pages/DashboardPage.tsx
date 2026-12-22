import { useQuery } from '@tanstack/react-query';
import { BookOpen, ClipboardList, Layers3, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { StatCard } from '@/components/dashboard/StatCard';
import { DataTable } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchAssignments } from '@/services/assignmentApi';
import { fetchTeacherQuizResults, type TeacherQuizResult } from '@/services/quizApi';
import { fetchMyTeacherBatches, fetchMyTeacherCourses, fetchMyTeacherStudents } from '@/services/teacherApi';
import { formatDateTime } from '@/utils/datetime';
import { liveQueryOptions } from '@/utils/liveQuery';
import { batchStatusLabel } from '@/utils/statusLabels';

export function TeacherDashboardPage() {
  const { user, token } = useAuth();
  const coursesQuery = useQuery({ queryKey: ['teacher-courses'], queryFn: () => fetchMyTeacherCourses(token) });
  const batchesQuery = useQuery({ queryKey: ['teacher-batches'], queryFn: () => fetchMyTeacherBatches(token) });
  const studentsQuery = useQuery({ queryKey: ['teacher-students'], queryFn: () => fetchMyTeacherStudents(token) });
  const assignmentsQuery = useQuery({ queryKey: ['teacher-assignments'], queryFn: () => fetchAssignments(token) });
  const resultsQuery = useQuery({
    queryKey: ['teacher-quiz-results'],
    queryFn: () => fetchTeacherQuizResults(token),
    enabled: Boolean(token),
    ...liveQueryOptions,
  });
  const [studentSearch, setStudentSearch] = useState('');
  const loading = coursesQuery.isLoading || batchesQuery.isLoading || studentsQuery.isLoading || assignmentsQuery.isLoading;
  const failed = coursesQuery.isError || batchesQuery.isError || studentsQuery.isError || assignmentsQuery.isError;
  const upcomingAssignments = (assignmentsQuery.data ?? []).slice(0, 5);
  const activeBatches = (batchesQuery.data ?? []).filter((batch) => batch.status === 'STARTED' || batch.status === 'ACTIVE' || batch.status === 'UNDER_REGISTRATION' || batch.status === 'UPCOMING');
  const filteredResults = useMemo(() => {
    const query = studentSearch.trim().toLowerCase();
    const results = resultsQuery.data ?? [];
    const matched = query
      ? results.filter((result) => `${result.studentName} ${result.studentEmail}`.toLowerCase().includes(query))
      : results;
    return query ? matched : matched.slice(0, 8);
  }, [resultsQuery.data, studentSearch]);

  return (
    <div>
      <PageHeader
        eyebrow="Teacher"
        title={`Welcome${user ? `, ${user.name}` : ''}`}
        description="Assigned courses, batches, students, and assignments are summarized from live academy records."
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
          title="Teaching records unavailable"
          description="Assigned work appears only after the teacher APIs respond."
          onRetry={() => {
            void coursesQuery.refetch();
            void batchesQuery.refetch();
            void studentsQuery.refetch();
            void assignmentsQuery.refetch();
          }}
        />
      ) : null}
      {!loading && !failed ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Courses" value={coursesQuery.data?.length ?? 0} to="/teacher/courses" icon={<BookOpen className="h-5 w-5 text-lime" />} />
            <StatCard label="Batches" value={batchesQuery.data?.length ?? 0} to="/teacher/batches" icon={<Layers3 className="h-5 w-5 text-lime" />} />
            <StatCard label="Students" value={studentsQuery.data?.length ?? 0} to="/teacher/students" icon={<Users className="h-5 w-5 text-lime" />} />
            <StatCard
              label="Assignments"
              value={assignmentsQuery.data?.length ?? 0}
              to="/teacher/assignments"
              icon={<ClipboardList className="h-5 w-5 text-lime" />}
            />
          </div>
          <section className="mt-8 rounded-[28px] border border-line bg-charcoal p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">Quiz results</h2>
                <p className="mt-1 text-sm text-muted">Student quiz scores arrive here as soon as a quiz is completed.</p>
              </div>
              <Link to="/teacher/quizzes" className="text-sm text-lime">
                Manage quizzes
              </Link>
            </div>
            <div className="mb-4 max-w-sm">
              <Input
                label="Search student"
                value={studentSearch}
                onChange={(event) => setStudentSearch(event.target.value)}
                placeholder="Search by student name or email"
              />
            </div>
            {resultsQuery.isError ? <p className="text-sm text-muted">Quiz results appear after the academy server responds.</p> : null}
            {resultsQuery.isLoading ? <Skeleton className="h-32" /> : null}
            {resultsQuery.data ? (
              <DataTable
                rows={filteredResults}
                rowKey={(row: TeacherQuizResult) => row.id}
                emptyTitle={studentSearch.trim() ? 'No matching students' : 'No quiz results yet'}
                emptyDescription={
                  studentSearch.trim()
                    ? 'Try another student name or email.'
                    : 'Scores appear here after a student completes one of your published quizzes.'
                }
                columns={[
                  { key: 'student', header: 'Student', render: (row) => <span className="font-semibold">{row.studentName}</span> },
                  { key: 'quiz', header: 'Quiz', render: (row) => row.quizTitle },
                  { key: 'course', header: 'Course', render: (row) => row.courseTitle },
                  { key: 'score', header: 'Score', className: 'whitespace-nowrap', render: (row) => `${row.score}/${row.totalPoints}` },
                  { key: 'percentage', header: 'Percentage', className: 'whitespace-nowrap', render: (row) => `${row.percentage}%` },
                  {
                    key: 'status',
                    header: 'Result',
                    className: 'whitespace-nowrap',
                    render: (row) => (row.passed ? 'Passed' : 'Needs practice'),
                  },
                  { key: 'submitted', header: 'Submitted', className: 'whitespace-nowrap', render: (row) => formatDateTime(row.submittedAt) },
                ]}
              />
            ) : null}
          </section>
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            <section className="rounded-[28px] border border-line bg-charcoal p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-2xl">Active batches</h2>
                <Link to="/teacher/batches" className="text-sm text-lime">
                  View all
                </Link>
              </div>
              {activeBatches.length === 0 ? <p className="text-sm text-muted">No active batches yet.</p> : null}
              <div className="grid gap-3">
                {activeBatches.slice(0, 4).map((batch) => (
                  <div key={batch._id ?? batch.name} className="rounded-2xl border border-line px-4 py-3">
                    <p className="font-semibold">{batch.name}</p>
                    <p className="text-sm text-muted">
                      {typeof batch.course === 'object' ? batch.course?.title : 'Course'} · {batchStatusLabel(batch.status)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
            <section className="rounded-[28px] border border-line bg-charcoal p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-2xl">Recent assignments</h2>
                <Link to="/teacher/assignments" className="text-sm text-lime">
                  View all
                </Link>
              </div>
              {upcomingAssignments.length === 0 ? <p className="text-sm text-muted">No assignments published yet.</p> : null}
              <div className="grid gap-3">
                {upcomingAssignments.map((assignment) => (
                  <div key={assignment._id ?? assignment.id ?? assignment.title} className="rounded-2xl border border-line px-4 py-3">
                    <p className="font-semibold">{assignment.title}</p>
                    <p className="text-sm text-muted">
                      {typeof assignment.course === 'object' ? assignment.course?.title : 'Course'} · Due {formatDateTime(assignment.dueAt)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
