import { useQuery } from '@tanstack/react-query';
import { BookOpen, ClipboardList, GraduationCap, Layers3, Users, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { StatCard } from '@/components/dashboard/StatCard';
import { Badge } from '@/components/ui/Badge';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchAdminAdmissions } from '@/services/admissionApi';
import { fetchBatches } from '@/services/batchApi';
import { fetchAdminCourses } from '@/services/courseApi';
import { fetchTeachers } from '@/services/teacherApi';
import { fetchAdminWorkshops } from '@/services/workshopApi';
import { formatDateTime } from '@/utils/datetime';
import { admissionStatusLabel } from '@/utils/statusLabels';

export function AdminDashboardPage() {
  const { user, token } = useAuth();
  const admissionsQuery = useQuery({ queryKey: ['admin-admissions', ''], queryFn: () => fetchAdminAdmissions(token) });
  const teachersQuery = useQuery({ queryKey: ['admin-teachers'], queryFn: () => fetchTeachers(token) });
  const coursesQuery = useQuery({ queryKey: ['admin-courses'], queryFn: () => fetchAdminCourses(token) });
  const batchesQuery = useQuery({ queryKey: ['admin-batches'], queryFn: () => fetchBatches(token) });
  const workshopsQuery = useQuery({ queryKey: ['admin-workshops'], queryFn: () => fetchAdminWorkshops(token) });

  const loading = admissionsQuery.isLoading || teachersQuery.isLoading || coursesQuery.isLoading || batchesQuery.isLoading || workshopsQuery.isLoading;
  const failed = admissionsQuery.isError || teachersQuery.isError || coursesQuery.isError || batchesQuery.isError || workshopsQuery.isError;
  const admissions = admissionsQuery.data ?? [];
  const pending = admissions.filter((item) => item.status === 'PENDING_REVIEW' || item.status === 'UNDER_REVIEW').length;
  const approved = admissions.filter((item) => item.status === 'APPROVED').length;
  const draftCourses = (coursesQuery.data ?? []).filter((course) => course.status === 'DRAFT' || !course.status).length;
  const activeCourses = (coursesQuery.data ?? []).filter((course) => course.status === 'PUBLISHED').length;
  const recentAdmissions = admissions.slice(0, 5);

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Academy operations"
        description={`${user ? `Signed in as ${user.name}. ` : ''}Live counts from admissions, teachers, courses, and batches.`}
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
          description="Admin counts appear only after the academy APIs respond."
          onRetry={() => {
            void admissionsQuery.refetch();
            void teachersQuery.refetch();
            void coursesQuery.refetch();
            void batchesQuery.refetch();
            void workshopsQuery.refetch();
          }}
        />
      ) : null}
      {!loading && !failed ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Pending admissions"
              value={pending}
              hint={`${admissions.length} total applications`}
              to="/admin/admissions"
              icon={<ClipboardList className="h-5 w-5 text-lime" />}
            />
            <StatCard
              label="Approved students"
              value={approved}
              hint="Approved admissions become enrolled students"
              to="/admin/admissions"
              icon={<Users className="h-5 w-5 text-lime" />}
            />
            <StatCard
              label="Teachers"
              value={teachersQuery.data?.length ?? 0}
              hint="Invited and active faculty"
              to="/admin/teachers"
              icon={<GraduationCap className="h-5 w-5 text-lime" />}
            />
            <StatCard
              label="Active courses"
              value={activeCourses}
              hint={`${draftCourses} draft courses waiting for a batch`}
              to="/admin/courses"
              icon={<BookOpen className="h-5 w-5 text-lime" />}
            />
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <StatCard
              label="Batches"
              value={batchesQuery.data?.length ?? 0}
              hint="Link a batch to activate a draft course"
              to="/admin/batches"
              icon={<Layers3 className="h-5 w-5 text-lime" />}
            />
            <StatCard
              label="Workshops"
              value={workshopsQuery.data?.length ?? 0}
              hint={`${(workshopsQuery.data ?? []).filter((item) => item.status === 'PUBLISHED').length} published on the public site`}
              to="/admin/workshops"
              icon={<Video className="h-5 w-5 text-lime" />}
            />
            <article className="rounded-[28px] border border-line bg-charcoal p-5">
              <p className="text-sm text-muted">Next actions</p>
              <ul className="mt-4 grid gap-2 text-sm text-warm">
                <li>Create a course. It stays in draft until a batch is linked.</li>
                <li>Add a batch with start and end dates. Admission closes one day before start.</li>
                <li>Review admissions and update status from the table dropdown.</li>
              </ul>
            </article>
          </div>
          <section className="mt-8 rounded-[28px] border border-line bg-charcoal p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl">Recent admissions</h2>
              <Link to="/admin/admissions" className="text-sm text-lime">
                Open admissions
              </Link>
            </div>
            {recentAdmissions.length === 0 ? (
              <p className="text-sm text-muted">No applications have been submitted yet.</p>
            ) : (
              <div className="grid gap-3">
                {recentAdmissions.map((application) => {
                  const courseTitle =
                    typeof application.course === 'object' ? application.course?.title : application.course;
                  return (
                    <div
                      key={application._id ?? application.applicationId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3"
                    >
                      <div>
                        <p className="font-semibold">{application.applicantSnapshot?.fullName ?? 'Applicant'}</p>
                        <p className="text-sm text-muted">
                          {courseTitle ?? 'Course'} · {formatDateTime(application.createdAt)}
                        </p>
                      </div>
                      <Badge tone="mint">{admissionStatusLabel(application.status)}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
