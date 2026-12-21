import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchMyTeacherCourses } from '@/services/teacherApi';
import { formatDate, recordId } from '@/utils/datetime';
import { courseStatusLabel } from '@/utils/statusLabels';

export function TeacherCoursesPage() {
  const { token } = useAuth();
  const coursesQuery = useQuery({
    queryKey: ['teacher-courses'],
    queryFn: () => fetchMyTeacherCourses(token),
  });

  return (
    <div>
      <PageHeader eyebrow="Teacher" title="My Courses" description="Assigned courses are listed with category, level, duration, and status." />
      {coursesQuery.isLoading ? <Skeleton className="h-40" /> : null}
      {coursesQuery.isError ? (
        <ErrorState
          title="Assigned courses could not be loaded"
          description="Only courses assigned by Admin are shown."
          onRetry={() => {
            void coursesQuery.refetch();
          }}
        />
      ) : null}
      {coursesQuery.data ? (
        <DataTable
          rows={coursesQuery.data}
          rowKey={(row) => recordId(row) || row.title}
          emptyTitle="No assigned courses"
          emptyDescription="Admin has not assigned a course to this teacher yet."
          columns={[
            { key: 'title', header: 'Course', render: (row) => <span className="font-semibold">{row.title}</span> },
            { key: 'category', header: 'Category', render: (row) => row.category ?? '—' },
            { key: 'level', header: 'Level', render: (row) => row.level ?? '—' },
            { key: 'duration', header: 'Duration', render: (row) => row.duration ?? '—' },
            { key: 'status', header: 'Status', render: (row) => courseStatusLabel(row.status) },
            { key: 'created', header: 'Created', render: (row) => formatDate(row.createdAt) },
          ]}
        />
      ) : null}
    </div>
  );
}
